import type { Metadata } from "next";
import Link from "next/link";
import { firstSearchParam } from "@/app/_shared/search-params";
import { IntentLink } from "@/components/app/intent-link";
import { OrderStatusBadge } from "@/components/order/order-status-badge";
import { BUTTON_CLASSES } from "@/components/ui/button-styles";
import { formatRupiah } from "@/components/ui/format";
import { SearchIcon } from "@/components/ui/icons";
import { ProductionStatusBadge } from "@/components/workspace/production-status-badge";
import { requireAdmin } from "@/composition/auth";
import { getOrderService } from "@/composition/orders";
import { getProductionService } from "@/composition/production";
import { adminInvitationPath, adminOrderPath, ROUTES } from "@/config/routes";
import { AdminPageHeader, Panel } from "../admin-ui";

export const metadata: Metadata = { title: "Cari" };

/** Blocking render: the results are request-time and must match the query exactly. */
export const instant = false;

const RESULT_LIMIT = 5;

type Props = PageProps<"/admin/cari">;

export default function AdminSearchPage({ searchParams }: Props) {
  return <SearchResults searchParams={searchParams} />;
}

async function SearchResults({ searchParams }: Pick<Props, "searchParams">) {
  const [, query] = await Promise.all([requireAdmin(), searchParams]);
  const q = firstSearchParam(query.q)?.trim() ?? "";

  return (
    <>
      <AdminPageHeader
        title="Cari"
        description={
          q
            ? `Hasil untuk “${q}” di pesanan dan undangan.`
            : "Cari customer, pesanan, atau undangan dari satu tempat."
        }
      />

      <search className="mb-5 block max-w-xl">
        <form action={ROUTES.adminSearch} className="flex items-center gap-2">
          <label className="flex min-h-11 flex-1 items-center gap-2 rounded-lg border-2 border-ink bg-surface px-3 text-ink-soft focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ink">
            <SearchIcon />
            <span className="sr-only">Cari pesanan atau undangan</span>
            <input
              type="search"
              name="q"
              defaultValue={q}
              placeholder="Nama customer, email, atau slug undangan"
              className="min-h-11 w-full bg-transparent text-sm text-ink outline-none"
            />
          </label>
          <button type="submit" className={BUTTON_CLASSES.primary}>
            Cari
          </button>
        </form>
      </search>

      {q ? (
        <SearchBodies q={q} />
      ) : (
        <section className="grid gap-4 sm:grid-cols-3">
          <QuickLink
            href={`${ROUTES.adminOrders}?status=awaiting_verification`}
            title="Verifikasi pembayaran"
            body="Bukti transfer yang menunggu dicek."
          />
          <QuickLink
            href={`${ROUTES.adminInvitations}?status=in_production`}
            title="Undangan dikerjakan"
            body="Antrean yang perlu disusun tim."
          />
          <QuickLink
            href={ROUTES.adminLibrary}
            title="Perpustakaan"
            body="Komponen dan tema yang dipakai editor."
          />
        </section>
      )}
    </>
  );
}

async function SearchBodies({ q }: { readonly q: string }) {
  const admin = await requireAdmin();
  const [orders, production] = await Promise.all([
    getOrderService("render"),
    getProductionService("render"),
  ]);
  const [orderPage, invitationPage] = await Promise.all([
    orders.listOrders(admin, { search: q, page: 1 }),
    production.list(admin, { search: q, page: 1 }),
  ]);
  const orderItems = orderPage.orders.slice(0, RESULT_LIMIT);
  const invitationItems = invitationPage.invitations.slice(0, RESULT_LIMIT);

  return (
    <div className="grid gap-5 xl:grid-cols-2 xl:items-start">
      <Panel
        title={`Pesanan (${orderPage.total})`}
        actions={
          orderPage.total > RESULT_LIMIT ? (
            <Link
              href={`${ROUTES.adminOrders}?q=${encodeURIComponent(q)}`}
              className="text-sm font-medium text-ink underline underline-offset-4"
            >
              Lihat semua
            </Link>
          ) : null
        }
      >
        {orderItems.length === 0 ? (
          <p className="text-sm text-ink-soft">Tidak ada pesanan yang cocok.</p>
        ) : (
          <ul className="divide-y divide-line">
            {orderItems.map((order) => (
              <li key={order.id}>
                <IntentLink
                  href={adminOrderPath(order.id)}
                  className="flex flex-wrap items-center justify-between gap-2 py-3 hover:bg-brand-soft"
                >
                  <span className="min-w-0">
                    <span className="block truncate font-semibold text-ink">
                      {order.customer.fullName || order.customer.email}
                    </span>
                    <span className="block truncate text-sm text-ink-soft">
                      {order.customer.email} · Paket {order.package.name} ·{" "}
                      {formatRupiah(order.totalPriceIdr)}
                    </span>
                  </span>
                  <OrderStatusBadge status={order.status} />
                </IntentLink>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel
        title={`Undangan (${invitationPage.total})`}
        actions={
          invitationPage.total > RESULT_LIMIT ? (
            <Link
              href={`${ROUTES.adminInvitations}?q=${encodeURIComponent(q)}`}
              className="text-sm font-medium text-ink underline underline-offset-4"
            >
              Lihat semua
            </Link>
          ) : null
        }
      >
        {invitationItems.length === 0 ? (
          <p className="text-sm text-ink-soft">
            Tidak ada undangan yang cocok. Coba nama customer atau slug.
          </p>
        ) : (
          <ul className="divide-y divide-line">
            {invitationItems.map((invitation) => (
              <li key={invitation.id}>
                <IntentLink
                  href={adminInvitationPath(invitation.id)}
                  className="flex flex-wrap items-center justify-between gap-2 py-3 hover:bg-brand-soft"
                >
                  <span className="min-w-0">
                    <span className="block truncate font-semibold text-ink">
                      {invitation.brief
                        ? `${invitation.brief.groom.nickname} & ${invitation.brief.bride.nickname}`
                        : (invitation.coverTitle ?? invitation.slug)}
                    </span>
                    <span className="block truncate text-sm text-ink-soft">
                      /{invitation.slug} · {invitation.order.customer.email}
                    </span>
                  </span>
                  <ProductionStatusBadge status={invitation.status} />
                </IntentLink>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}

function QuickLink({
  href,
  title,
  body,
}: {
  readonly href: string;
  readonly title: string;
  readonly body: string;
}) {
  return (
    <Link
      href={href}
      className="nb-card block space-y-1 p-5 hover:bg-brand-soft"
    >
      <span className="block font-semibold text-ink">{title}</span>
      <span className="block text-sm text-ink-soft">{body}</span>
    </Link>
  );
}
