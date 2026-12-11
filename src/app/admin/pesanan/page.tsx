import type { Metadata } from "next";
import { cacheLife, cacheTag } from "next/cache";
import Form from "next/form";
import Link from "next/link";
import {
  firstSearchParam,
  pageFromSearchParam,
} from "@/app/_shared/search-params";
import type { OrderProofFilter } from "@/application/order/order-repository";
import { ORDERS_PAGE_SIZE } from "@/application/order/order-service";
import { ORDER_STATUS_LABELS } from "@/components/order/order-status-badge";
import { BUTTON_CLASSES } from "@/components/ui/button-styles";
import { Dropdown } from "@/components/ui/dropdown";
import { formatNumber } from "@/components/ui/format";
import { PlusIcon, SearchIcon } from "@/components/ui/icons";
import { Pagination, pageCountFor } from "@/components/ui/pagination";
import { SavedFilters } from "@/components/workspace/saved-filters";
import { getProfileInPrivateCache, requireAdmin } from "@/composition/auth";
import { listPackageOffers } from "@/composition/catalog";
import { getOrderService } from "@/composition/orders";
import { PRIVATE_PAGES_TAG } from "@/composition/private-pages";
import { ROUTES } from "@/config/routes";
import { isAdmin } from "@/domain/account/profile";
import {
  isOrderStatus,
  ORDER_STATUSES,
  type OrderStatus,
} from "@/domain/order/order-status";
import { AdminPageHeader, Panel } from "../admin-ui";
import { OrderTable } from "./order-table";

export const metadata: Metadata = { title: "Pesanan" };

/** Blocking render (see src/app/u/[slug]/page.tsx): the data is fast, a streamed fallback is not. */
export const instant = false;

/** Tabs follow the order's life: payment, check, paid, in progress, done. */
const TABS: readonly (OrderStatus | undefined)[] = [
  undefined,
  ...ORDER_STATUSES,
];

interface ListFilter {
  readonly status?: OrderStatus | undefined;
  readonly search?: string | undefined;
  readonly packageCode?: string | undefined;
  readonly proof?: OrderProofFilter | undefined;
  readonly page?: number;
}

function listQuery(filter: ListFilter): string {
  const params = new URLSearchParams();
  if (filter.status) params.set("status", filter.status);
  if (filter.search) params.set("q", filter.search);
  if (filter.packageCode) params.set("paket", filter.packageCode);
  if (filter.proof) {
    params.set("bukti", filter.proof === "with" ? "ada" : "belum");
  }
  if (filter.page && filter.page > 1) {
    params.set("halaman", String(filter.page));
  }
  return params.toString();
}

function listHref(filter: ListFilter): string {
  const query = listQuery(filter);
  return query ? `${ROUTES.adminOrders}?${query}` : ROUTES.adminOrders;
}

export default function AdminOrdersPage({
  searchParams,
}: PageProps<"/admin/pesanan">) {
  return (
    <>
      <AdminPageHeader
        title="Pesanan"
        description="Catat pesanan, cek bukti transfer, lalu verifikasi. Setelah lunas, lanjut kelola daftar tamu."
        actions={
          <Link href={ROUTES.adminNewOrder} className={BUTTON_CLASSES.primary}>
            <PlusIcon />
            Tambah pesanan
          </Link>
        }
      />
      <OrderList searchParams={searchParams} />
    </>
  );
}

/**
 * The list and its counts for this admin, cached per session ("use cache: private"): the
 * sidebar link prefetches it, so opening Pesanan shows the list without a round trip to
 * the server. Saving anywhere (refresh/updateTag) clears it; otherwise it is at most 30
 * seconds old. Null when the session is not an admin's (the page then redirects).
 */
async function loadOrders(
  status: OrderStatus | undefined,
  search: string | undefined,
  packageCode: string | undefined,
  proof: OrderProofFilter | undefined,
  page: number,
) {
  "use cache: private";
  cacheLife({ stale: 30 });
  cacheTag(PRIVATE_PAGES_TAG);
  const admin = await getProfileInPrivateCache();
  if (!admin || !isAdmin(admin)) return null;
  const service = await getOrderService("prefetch");
  const [list, counts, packages] = await Promise.all([
    service.listOrders(admin, {
      page,
      ...(status ? { status } : {}),
      ...(search ? { search } : {}),
      ...(packageCode ? { packageCode } : {}),
      ...(proof ? { proof } : {}),
    }),
    service.countOrdersByStatus(admin),
    listPackageOffers(),
  ]);
  return {
    list,
    counts,
    packages: packages.map((pkg) => ({ code: pkg.code, name: pkg.name })),
  };
}

function proofFrom(value: string | undefined): OrderProofFilter | undefined {
  if (value === "ada") return "with";
  if (value === "belum") return "without";
  return undefined;
}

const FILTER_LINK =
  "flex min-h-10 items-center rounded-lg px-2 text-sm text-ink hover:bg-paper aria-[current=true]:bg-brand-soft aria-[current=true]:font-semibold";

const PROOF_OPTIONS = [
  { value: undefined, label: "Semua" },
  { value: "with", label: "Ada bukti" },
  { value: "without", label: "Belum ada bukti" },
] as const;

/** "Filter ▾": package and transfer proof, on top of the status tab and the search. */
function FilterMenu({
  filter,
  packages,
}: {
  readonly filter: ListFilter;
  readonly packages: readonly {
    readonly code: string;
    readonly name: string;
  }[];
}) {
  const active = Boolean(filter.packageCode || filter.proof);
  return (
    <Dropdown label={active ? "Filter · aktif" : "Filter"} active={active}>
      <div className="space-y-3">
        <div>
          <p className="px-2 pb-1 text-xs font-semibold tracking-wider text-ink-soft uppercase">
            Paket
          </p>
          <Link
            href={listHref({ ...filter, packageCode: undefined })}
            aria-current={!filter.packageCode}
            className={FILTER_LINK}
          >
            Semua paket
          </Link>
          {packages.map((pkg) => (
            <Link
              key={pkg.code}
              href={listHref({ ...filter, packageCode: pkg.code })}
              aria-current={filter.packageCode === pkg.code}
              className={FILTER_LINK}
            >
              {pkg.name}
            </Link>
          ))}
        </div>
        <div className="border-t border-line pt-2">
          <p className="px-2 pb-1 text-xs font-semibold tracking-wider text-ink-soft uppercase">
            Bukti transfer
          </p>
          {PROOF_OPTIONS.map((item) => (
            <Link
              key={item.label}
              href={listHref({ ...filter, proof: item.value })}
              aria-current={filter.proof === item.value}
              className={FILTER_LINK}
            >
              {item.label}
            </Link>
          ))}
        </div>
      </div>
    </Dropdown>
  );
}

function SearchBox({ filter }: { readonly filter: ListFilter }) {
  return (
    <Form action={ROUTES.adminOrders} className="min-w-60 flex-1 sm:max-w-md">
      {filter.status ? (
        <input type="hidden" name="status" value={filter.status} />
      ) : null}
      {filter.packageCode ? (
        <input type="hidden" name="paket" value={filter.packageCode} />
      ) : null}
      {filter.proof ? (
        <input
          type="hidden"
          name="bukti"
          value={filter.proof === "with" ? "ada" : "belum"}
        />
      ) : null}
      <label className="flex min-h-11 items-center gap-2.5 rounded-xl border border-line bg-surface px-3.5 text-ink-soft focus-within:border-ink focus-within:ring-2 focus-within:ring-brand/40">
        <SearchIcon />
        <span className="sr-only">Cari nama atau email customer</span>
        <input
          type="search"
          name="q"
          defaultValue={filter.search}
          placeholder="Cari nama / email"
          className="min-h-11 w-full bg-transparent text-sm text-ink outline-none placeholder:text-ink-soft"
        />
      </label>
    </Form>
  );
}

async function OrderList({
  searchParams,
}: Pick<PageProps<"/admin/pesanan">, "searchParams">) {
  const query = await searchParams;
  const rawStatus = firstSearchParam(query.status);
  const status = rawStatus && isOrderStatus(rawStatus) ? rawStatus : undefined;
  const search = firstSearchParam(query.q)?.trim() || undefined;
  const packageCode = firstSearchParam(query.paket)?.trim() || undefined;
  const proof = proofFrom(firstSearchParam(query.bukti));
  const page = pageFromSearchParam(query.halaman);
  const filter: ListFilter = { status, search, packageCode, proof };

  const data = await loadOrders(status, search, packageCode, proof, page);
  if (!data) {
    await requireAdmin();
    return null;
  }
  const {
    list: { orders, total },
    counts,
    packages,
  } = data;
  const allCount = Object.values(counts).reduce((sum, n) => sum + n, 0);
  const packageName = packages.find((pkg) => pkg.code === packageCode)?.name;
  const viewLabel =
    [
      status ? ORDER_STATUS_LABELS[status] : null,
      packageName ?? null,
      proof ? (proof === "with" ? "Ada bukti" : "Belum ada bukti") : null,
      search ? `"${search}"` : null,
    ]
      .filter(Boolean)
      .join(" · ") || "Semua pesanan";
  const filtered = Boolean(status || search || packageCode || proof);

  return (
    <div className="space-y-4">
      <nav aria-label="Filter status" className="border-b border-line">
        <ul className="no-scrollbar -mb-px flex gap-1 overflow-x-auto">
          {TABS.map((tab) => (
            <li key={tab ?? "all"}>
              <Link
                href={listHref({ ...filter, status: tab })}
                prefetch
                aria-current={tab === status ? "page" : undefined}
                className="inline-flex min-h-12 items-center gap-2 border-b-2 border-transparent px-3 text-[15px] font-medium whitespace-nowrap text-ink-soft transition-colors hover:text-ink aria-[current=page]:border-ink aria-[current=page]:font-semibold aria-[current=page]:text-ink"
              >
                {tab ? ORDER_STATUS_LABELS[tab] : "Semua"}
                <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-semibold text-ink tabular-nums">
                  {formatNumber(tab ? counts[tab] : allCount)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <div className="flex flex-wrap items-center gap-2">
        <SearchBox filter={filter} />
        <FilterMenu filter={filter} packages={packages} />
        <SavedFilters
          path={ROUTES.adminOrders}
          query={listQuery(filter)}
          label={viewLabel}
        />
      </div>

      <Panel flush>
        <OrderTable
          orders={orders}
          total={total}
          empty={
            <>
              Tidak ada pesanan yang cocok.{" "}
              {filtered ? (
                <Link
                  href={ROUTES.adminOrders}
                  className="text-ink underline underline-offset-4"
                >
                  Lihat semua
                </Link>
              ) : null}
            </>
          }
        />
      </Panel>

      <Pagination
        page={page}
        pageCount={pageCountFor(total, ORDERS_PAGE_SIZE)}
        hrefForPage={(target) => listHref({ ...filter, page: target })}
      />
    </div>
  );
}
