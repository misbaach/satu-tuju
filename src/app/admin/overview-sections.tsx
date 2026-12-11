import Link from "next/link";
import type {
  AdminOverview,
  OrderView,
} from "@/application/order/order-repository";
import { IntentLink } from "@/components/app/intent-link";
import {
  ORDER_STATUS_DOT,
  ORDER_STATUS_LABELS,
  OrderStatusBadge,
} from "@/components/order/order-status-badge";
import { formatNumber, formatRupiah } from "@/components/ui/format";
import { PRODUCTION_STATUS_LABELS } from "@/components/workspace/production-status-badge";
import { adminOrderPath, ROUTES } from "@/config/routes";
import type { ProductionStatus } from "@/domain/invitation/production";
import { ORDER_STATUSES, type OrderStatus } from "@/domain/order/order-status";
import { Metric, PANEL_LINK, Panel } from "./admin-ui";
import { amountOf, OrderActionLink, ProofNote } from "./pesanan/order-table";

/** Invitation statuses on the overview, the team's work first. */
const PRODUCTION_ROWS: readonly ProductionStatus[] = [
  "in_production",
  "revision_requested",
  "awaiting_approval",
  "awaiting_brief",
];

const SHORT_TIME = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Jakarta",
});

export function OverviewMetrics({
  overview,
  counts,
}: {
  readonly overview: AdminOverview;
  readonly counts: Readonly<Record<OrderStatus, number>>;
}) {
  return (
    <div className="mb-5 grid grid-cols-2 gap-4 xl:grid-cols-4">
      <Metric
        label="Pendapatan bulan ini"
        value={formatRupiah(overview.revenueThisMonthIdr)}
        hint="Dari pembayaran terverifikasi"
        tone="brand"
      />
      <Metric
        label="Pesanan bulan ini"
        value={formatNumber(overview.ordersThisMonth)}
        hint={`${formatNumber(counts.awaiting_payment)} menunggu pembayaran`}
      />
      <Metric
        label="Undangan tayang"
        value={formatNumber(overview.publishedInvitations)}
        hint="Sudah dipublikasikan"
      />
      <Metric
        label="Customer terdaftar"
        value={formatNumber(overview.customers)}
        hint="Akun aktif"
      />
    </div>
  );
}

/** "Perlu tindakan": proofs to check first, then paid orders to start. */
export function OverviewQueue({
  queue,
  pendingTotal,
  verifyHref,
}: {
  readonly queue: readonly OrderView[];
  readonly pendingTotal: number;
  readonly verifyHref: string;
}) {
  return (
    <Panel
      title={
        <span className="inline-flex items-center gap-2">
          Perlu tindakan
          {pendingTotal > 0 ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-brand-soft px-2 py-0.5 text-sm font-semibold text-brand-ink">
              <span
                aria-hidden="true"
                className="size-1.5 rounded-full bg-current"
              />
              {formatNumber(pendingTotal)}
            </span>
          ) : null}
        </span>
      }
      actions={
        <Link href={verifyHref} className={PANEL_LINK}>
          Lihat semua
        </Link>
      }
      flush
    >
      {queue.length === 0 ? (
        <p className="px-5 py-12 text-center text-sm text-ink-soft">
          Tidak ada yang perlu dicek. Bukti transfer baru akan muncul di sini.
        </p>
      ) : (
        <ul className="divide-y divide-line">
          {queue.map((order) => (
            <li
              key={order.id}
              className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 px-5 py-4 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_auto_130px]"
            >
              <div className="min-w-0">
                <IntentLink
                  href={adminOrderPath(order.id)}
                  className="block truncate font-semibold text-ink hover:underline hover:underline-offset-4"
                >
                  {order.customer.fullName || order.customer.email}
                </IntentLink>
                <p className="truncate font-mono text-xs whitespace-nowrap text-ink-soft">
                  #{order.id.slice(0, 8)} ·{" "}
                  {SHORT_TIME.format(new Date(order.createdAt))}
                </p>
              </div>
              <div className="text-sm max-md:col-span-2 max-md:row-start-2">
                <p className="text-ink">{order.package.name}</p>
                <p className="whitespace-nowrap">
                  <strong className="font-bold text-ink tabular-nums">
                    {amountOf(order)}
                  </strong>{" "}
                  · <ProofNote order={order} />
                </p>
              </div>
              <div className="max-md:col-start-2 max-md:row-start-1">
                <OrderStatusBadge status={order.status} />
              </div>
              <div className="max-md:col-span-2">
                <OrderActionLink order={order} className="w-full" />
              </div>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

export function OverviewStatusPanel({
  counts,
  totalOrders,
}: {
  readonly counts: Readonly<Record<OrderStatus, number>>;
  readonly totalOrders: number;
}) {
  return (
    <Panel title={`Status pesanan · ${formatNumber(totalOrders)}`}>
      {/* One bar split by status: the share of each at a glance. */}
      <div aria-hidden="true" className="mb-4 flex h-2 gap-1">
        {totalOrders === 0 ? (
          <span className="h-full flex-1 rounded-full bg-muted" />
        ) : (
          ORDER_STATUSES.filter((status) => counts[status] > 0).map(
            (status) => (
              <span
                key={status}
                className={`h-full rounded-full ${ORDER_STATUS_DOT[status]}`}
                style={{ flexGrow: counts[status] }}
              />
            ),
          )
        )}
      </div>
      <ul className="space-y-1">
        {ORDER_STATUSES.map((status) => (
          <li key={status}>
            <Link
              href={`${ROUTES.adminOrders}?status=${status}`}
              className="group flex min-h-10 items-center justify-between gap-2 text-[15px]"
            >
              <span className="flex items-center gap-2.5 text-ink group-hover:underline group-hover:underline-offset-4">
                <span
                  aria-hidden="true"
                  className={`size-2 rounded-full ${ORDER_STATUS_DOT[status]}`}
                />
                {ORDER_STATUS_LABELS[status]}
              </span>
              <span className="font-semibold text-ink tabular-nums">
                {formatNumber(counts[status])}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

export function OverviewProductionPanel({
  work,
}: {
  readonly work: Readonly<Record<ProductionStatus, number>>;
}) {
  return (
    <Panel
      title="Pengerjaan undangan"
      actions={
        <Link href={ROUTES.adminInvitations} className={PANEL_LINK}>
          Buka antrean
        </Link>
      }
    >
      <ul className="space-y-1">
        {PRODUCTION_ROWS.map((status) => (
          <li key={status}>
            <Link
              href={`${ROUTES.adminInvitations}?status=${status}`}
              className="group flex min-h-10 items-center justify-between gap-2 text-[15px]"
            >
              <span className="text-ink group-hover:underline group-hover:underline-offset-4">
                {PRODUCTION_STATUS_LABELS[status]}
              </span>
              <span className="font-semibold text-ink tabular-nums">
                {formatNumber(work[status])}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
