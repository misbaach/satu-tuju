import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import {
  firstSearchParam,
  pageFromSearchParam,
} from "@/app/_shared/search-params";
import { ORDERS_PAGE_SIZE } from "@/application/order/order-service";
import {
  ORDER_STATUS_DOT,
  ORDER_STATUS_LABELS,
} from "@/components/order/order-status-badge";
import { BUTTON_CLASSES } from "@/components/ui/button-styles";
import { formatNumber } from "@/components/ui/format";
import { SearchIcon } from "@/components/ui/icons";
import { Pagination, pageCountFor } from "@/components/ui/pagination";
import { SavedFilters } from "@/components/workspace/saved-filters";
import { requireAdmin } from "@/composition/auth";
import { getOrderService } from "@/composition/orders";
import { ROUTES } from "@/config/routes";
import { isOrderStatus, type OrderStatus } from "@/domain/order/order-status";
import { AdminPageHeader, Panel } from "../admin-ui";
import { OrderTable } from "./order-table";

export const metadata: Metadata = { title: "Pesanan" };

/** Blocking render (see src/app/u/[slug]/page.tsx): the data is fast, a streamed fallback is not. */
export const instant = false;

/** Tab order: what the admin has to act on comes first. */
const TABS: readonly (OrderStatus | undefined)[] = [
  undefined,
  "awaiting_verification",
  "paid",
  "awaiting_payment",
  "in_progress",
  "completed",
];

/** Statuses where the admin is the one who has to act next. */
const NEEDS_ADMIN: readonly OrderStatus[] = ["awaiting_verification", "paid"];

function listHref(filter: {
  readonly status?: OrderStatus | undefined;
  readonly search?: string | undefined;
  readonly page?: number;
}): string {
  const params = new URLSearchParams();
  if (filter.status) params.set("status", filter.status);
  if (filter.search) params.set("q", filter.search);
  if (filter.page && filter.page > 1)
    params.set("halaman", String(filter.page));
  const query = params.toString();
  return query ? `${ROUTES.adminOrders}?${query}` : ROUTES.adminOrders;
}

export default function AdminOrdersPage({
  searchParams,
}: PageProps<"/admin/pesanan">) {
  return (
    <>
      <AdminPageHeader
        title="Pesanan"
        description="Catat pesanan, cek bukti transfer, lalu verifikasi. Setelah lunas lanjut ke Kelola daftar tamu."
        actions={
          <Link href={ROUTES.adminNewOrder} className={BUTTON_CLASSES.quiet}>
            Catat pesanan manual
          </Link>
        }
      />
      <OrderList searchParams={searchParams} />
    </>
  );
}

async function OrderList({
  searchParams,
}: Pick<PageProps<"/admin/pesanan">, "searchParams">) {
  const [admin, query] = await Promise.all([requireAdmin(), searchParams]);
  const rawStatus = firstSearchParam(query.status);
  const status = rawStatus && isOrderStatus(rawStatus) ? rawStatus : undefined;
  const search = firstSearchParam(query.q)?.trim() || undefined;
  const page = pageFromSearchParam(query.halaman);

  const service = await getOrderService("render");
  const [{ orders, total }, counts] = await Promise.all([
    service.listOrders(admin, { status, search, page }),
    service.countOrdersByStatus(admin),
  ]);
  const allCount = Object.values(counts).reduce((sum, n) => sum + n, 0);
  const viewParams = new URLSearchParams();
  if (status) viewParams.set("status", status);
  if (search) viewParams.set("q", search);
  const viewLabel =
    [status ? ORDER_STATUS_LABELS[status] : null, search ? `"${search}"` : null]
      .filter(Boolean)
      .join(" · ") || "Semua pesanan";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="Filter status" className="flex flex-wrap gap-1.5">
          {TABS.map((tab) => {
            const count = tab ? counts[tab] : allCount;
            const urgent =
              tab !== undefined && NEEDS_ADMIN.includes(tab) && count > 0;
            return (
              <Link
                key={tab ?? "all"}
                href={listHref({ status: tab, search })}
                aria-current={tab === status ? "page" : undefined}
                className={`inline-flex min-h-11 items-center gap-2 rounded-lg border-2 px-3 text-sm font-medium transition-colors duration-150 aria-[current=page]:border-ink aria-[current=page]:bg-ink aria-[current=page]:text-white ${urgent ? "border-ink bg-gold-soft text-ink hover:bg-gold" : "border-transparent text-ink-soft hover:border-ink hover:bg-surface hover:text-ink"}`}
              >
                {tab ? (
                  <span
                    aria-hidden="true"
                    className={`size-2 rounded-full ${ORDER_STATUS_DOT[tab]}`}
                  />
                ) : null}
                {tab ? ORDER_STATUS_LABELS[tab] : "Semua"}
                <span className="rounded-full bg-surface/80 px-1.5 text-xs font-semibold text-ink tabular-nums ring-1 ring-ink/20">
                  {formatNumber(count)}
                </span>
              </Link>
            );
          })}
        </nav>
        <Form
          action={ROUTES.adminOrders}
          className="flex w-full items-center gap-2 sm:w-auto"
        >
          {status ? <input type="hidden" name="status" value={status} /> : null}
          <label className="flex min-h-11 flex-1 items-center gap-2 rounded-lg border-2 border-ink bg-surface px-3 text-ink-soft focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ink">
            <SearchIcon />
            <span className="sr-only">Cari nama atau email customer</span>
            <input
              type="search"
              name="q"
              defaultValue={search}
              placeholder="Cari nama / email"
              className="min-h-11 w-full bg-transparent text-sm text-ink outline-none"
            />
          </label>
          <button
            type="submit"
            className="min-h-11 shrink-0 rounded-lg border-2 border-ink bg-surface px-4 text-sm font-semibold text-ink hover:bg-muted"
          >
            Cari
          </button>
        </Form>
      </div>

      <SavedFilters
        path={ROUTES.adminOrders}
        query={viewParams.toString()}
        label={viewLabel}
      />

      <Panel flush>
        <OrderTable
          orders={orders}
          empty={
            <>
              Tidak ada pesanan
              {status ? ` "${ORDER_STATUS_LABELS[status]}"` : ""}
              {search ? ` untuk "${search}"` : ""}.{" "}
              {status || search ? (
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
        hrefForPage={(target) => listHref({ status, search, page: target })}
      />
    </div>
  );
}
