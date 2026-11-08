import Link from "next/link";
import type {
  AdminOverview,
  OrderView,
} from "@/application/order/order-repository";
import {
  ORDER_STATUS_DOT,
  ORDER_STATUS_LABELS,
} from "@/components/order/order-status-badge";
import { formatNumber, formatRupiah } from "@/components/ui/format";
import { ChevronRightIcon } from "@/components/ui/icons";
import {
  PRODUCTION_STATUS_DOT,
  PRODUCTION_STATUS_LABELS,
} from "@/components/workspace/production-status-badge";
import {
  adminLibraryPath,
  adminNewLibraryItemPath,
  ROUTES,
} from "@/config/routes";
import type { ProductionStatus } from "@/domain/invitation/production";
import { ORDER_STATUSES, type OrderStatus } from "@/domain/order/order-status";
import { Metric, Panel } from "./admin-ui";
import { OrderTable } from "./pesanan/order-table";

const RECENT_ORDERS = 8;

/** Invitation statuses on the overview, the team's work first. */
const PRODUCTION_ROWS: readonly ProductionStatus[] = [
  "in_production",
  "revision_requested",
  "awaiting_approval",
  "awaiting_brief",
];

const SHORTCUTS = [
  { href: adminNewLibraryItemPath("theme"), label: "Tambah tema baru" },
  { href: adminNewLibraryItemPath("component"), label: "Tambah komponen" },
  { href: adminLibraryPath("theme"), label: "Kelola tema" },
  { href: ROUTES.adminNewOrder, label: "Catat pesanan manual" },
  { href: ROUTES.gallery, label: "Lihat galeri publik" },
] as const;

const LINK_ACTION =
  "inline-flex min-h-11 items-center text-sm font-medium text-ink underline underline-offset-4";

export function OverviewMetrics({
  overview,
  counts,
}: {
  readonly overview: AdminOverview;
  readonly counts: Readonly<Record<OrderStatus, number>>;
}) {
  return (
    <div className="mb-5 grid grid-cols-2 gap-3 xl:grid-cols-4">
      <Metric
        label="Pendapatan bulan ini"
        value={formatRupiah(overview.revenueThisMonthIdr)}
        hint="Dari pembayaran yang sudah diverifikasi"
        tone="gold"
      />
      <Metric
        label="Pesanan bulan ini"
        value={formatNumber(overview.ordersThisMonth)}
        hint={`${formatNumber(counts.awaiting_payment)} masih menunggu pembayaran`}
      />
      <Metric
        label="Undangan tayang"
        value={formatNumber(overview.publishedInvitations)}
        hint="Sudah dipublikasikan"
      />
      <Metric
        label="Customer terdaftar"
        value={formatNumber(overview.customers)}
      />
    </div>
  );
}

export function OverviewQueues({
  queue,
  pendingTotal,
  recentOrders,
  verifyHref,
}: {
  readonly queue: readonly OrderView[];
  readonly pendingTotal: number;
  readonly recentOrders: readonly OrderView[];
  readonly verifyHref: string;
}) {
  return (
    <div className="min-w-0 space-y-5">
      <Panel
        title={`Perlu tindakan (${formatNumber(pendingTotal)})`}
        actions={
          <Link href={verifyHref} className={LINK_ACTION}>
            Lihat semua
          </Link>
        }
        flush
      >
        <OrderTable
          orders={queue}
          empty="Tidak ada yang perlu dicek. Bukti transfer baru akan muncul di sini."
        />
      </Panel>
      <Panel
        title="Pesanan terbaru"
        actions={
          <Link href={ROUTES.adminOrders} className={LINK_ACTION}>
            Semua pesanan
          </Link>
        }
        flush
      >
        <OrderTable
          orders={recentOrders.slice(0, RECENT_ORDERS)}
          empty="Belum ada pesanan."
        />
      </Panel>
    </div>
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
      <ul className="space-y-2.5">
        {ORDER_STATUSES.map((status) => {
          const count = counts[status];
          const share = totalOrders > 0 ? (count / totalOrders) * 100 : 0;
          return (
            <li key={status}>
              <Link
                href={`${ROUTES.adminOrders}?status=${status}`}
                className="group block"
              >
                <span className="flex items-center justify-between gap-2 text-sm">
                  <span className="flex items-center gap-2 text-ink group-hover:underline group-hover:underline-offset-4">
                    <span
                      aria-hidden="true"
                      className={`size-2 rounded-full ${ORDER_STATUS_DOT[status]}`}
                    />
                    {ORDER_STATUS_LABELS[status]}
                  </span>
                  <span className="font-semibold text-ink tabular-nums">
                    {formatNumber(count)}
                  </span>
                </span>
                <span
                  aria-hidden="true"
                  className="mt-1 block h-2 overflow-hidden rounded-full border border-ink bg-muted"
                >
                  <span
                    className={`block h-full ${ORDER_STATUS_DOT[status]}`}
                    style={{ width: `${share}%` }}
                  />
                </span>
              </Link>
            </li>
          );
        })}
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
        <Link href={ROUTES.adminInvitations} className={LINK_ACTION}>
          Buka antrean
        </Link>
      }
    >
      <ul className="-my-1 divide-y divide-line">
        {PRODUCTION_ROWS.map((status) => (
          <li key={status}>
            <Link
              href={`${ROUTES.adminInvitations}?status=${status}`}
              className="group flex min-h-11 items-center justify-between gap-2 text-sm"
            >
              <span className="flex items-center gap-2 text-ink group-hover:underline group-hover:underline-offset-4">
                <span
                  aria-hidden="true"
                  className={`size-2 rounded-full ${PRODUCTION_STATUS_DOT[status]}`}
                />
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

export function OverviewShortcuts() {
  return (
    <Panel title="Pintasan">
      <ul className="-my-1 divide-y divide-line">
        {SHORTCUTS.map((item) => (
          <li key={item.href}>
            <Link
              href={item.href}
              className="group flex min-h-11 items-center justify-between text-sm font-medium text-ink"
            >
              {item.label}
              <span className="text-ink-soft transition-transform duration-150 group-hover:translate-x-0.5">
                <ChevronRightIcon />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
