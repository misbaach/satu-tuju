import type { ReactNode } from "react";
import type { OrderView } from "@/application/order/order-repository";
import { IntentLink } from "@/components/app/intent-link";
import { OrderStatusBadge } from "@/components/order/order-status-badge";
import { buttonClass } from "@/components/ui/button-styles";
import {
  formatDateTime,
  formatNumber,
  formatRupiah,
} from "@/components/ui/format";
import { adminOrderPath } from "@/config/routes";
import type { OrderStatus } from "@/domain/order/order-status";
import { amountDueIdr } from "@/domain/order/payment";

/** What the row's button says: the admin's next move in this status. */
const ROW_ACTIONS: Readonly<
  Record<OrderStatus, { label: string; primary: boolean }>
> = {
  awaiting_payment: { label: "Buka", primary: false },
  awaiting_verification: { label: "Verifikasi", primary: true },
  paid: { label: "Mulai proses", primary: false },
  in_progress: { label: "Buka", primary: false },
  completed: { label: "Buka", primary: false },
};

export function amountOf(order: OrderView): string {
  return formatRupiah(amountDueIdr(order.totalPriceIdr, order.uniqueCode));
}

/** "Verifikasi", "Mulai proses" or "Buka": opens the order, where the action happens. */
export function OrderActionLink({
  order,
  className = "",
}: {
  readonly order: OrderView;
  readonly className?: string;
}) {
  const action = ROW_ACTIONS[order.status];
  const name = order.customer.fullName || order.customer.email;
  return (
    <IntentLink
      href={adminOrderPath(order.id)}
      className={`${buttonClass(action.primary ? "primary" : "secondary")} ${className}`}
    >
      {action.label}
      <span className="sr-only"> pesanan {name}</span>
    </IntentLink>
  );
}

/** "Bukti ✓" or "Tanpa bukti", under the amount. */
export function ProofNote({ order }: { readonly order: OrderView }) {
  return order.payment ? (
    <span className="text-ink-soft">bukti ✓</span>
  ) : (
    <span className="text-ink-soft">tanpa bukti</span>
  );
}

/** Pesanan · Pelanggan · Paket · Nominal · Status · Aksi (header and rows share it). */
const ROW_GRID =
  "md:grid md:grid-cols-[150px_minmax(0,1.6fr)_minmax(0,1fr)_minmax(0,0.9fr)_190px_140px] md:items-center md:gap-4";

/**
 * Dense, scannable order list (see the admin mockups): one row per order with the next
 * action on the right. On phones the columns fold into a short card.
 */
export function OrderTable({
  orders,
  total,
  empty,
}: {
  readonly orders: readonly OrderView[];
  /** All orders matching the filter, for "6 dari 6 pesanan". */
  readonly total?: number;
  readonly empty: ReactNode;
}) {
  if (orders.length === 0) {
    return (
      <div className="px-5 py-12 text-center text-sm text-ink-soft">
        {empty}
      </div>
    );
  }
  return (
    <div>
      <div
        aria-hidden="true"
        className={`hidden border-b border-line bg-paper/60 px-5 py-3 text-xs font-semibold tracking-wider text-ink-soft uppercase ${ROW_GRID}`}
      >
        <span>Pesanan</span>
        <span>Pelanggan</span>
        <span>Paket</span>
        <span>Nominal</span>
        <span>Status</span>
        <span>Aksi</span>
      </div>
      <ul aria-label="Daftar pesanan" className="divide-y divide-line">
        {orders.map((order) => {
          const name = order.customer.fullName || order.customer.email;
          return (
            <li
              key={order.id}
              className={`grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-1.5 px-5 py-4 ${ROW_GRID}`}
            >
              <span className="min-w-0 max-md:col-span-2 max-md:row-start-2">
                <span className="font-mono text-xs text-ink">
                  #{order.id.slice(0, 8)}
                </span>
                <span className="block text-sm whitespace-nowrap text-ink-soft max-md:inline max-md:pl-2">
                  {formatDateTime(order.createdAt)}
                </span>
              </span>
              <span className="min-w-0">
                <IntentLink
                  href={adminOrderPath(order.id)}
                  className="block truncate font-semibold text-ink hover:underline hover:underline-offset-4"
                >
                  {name}
                </IntentLink>
                <span className="block truncate text-sm text-ink-soft">
                  {order.customer.email}
                </span>
              </span>
              <span className="text-sm text-ink max-md:col-span-2">
                {order.package.name}
              </span>
              <span className="text-sm max-md:col-span-2">
                <span className="font-bold text-ink tabular-nums">
                  {amountOf(order)}
                </span>
                <span className="block max-md:inline max-md:pl-2">
                  <ProofNote order={order} />
                </span>
              </span>
              <span className="max-md:col-start-2 max-md:row-start-1 max-md:justify-self-end">
                <OrderStatusBadge status={order.status} />
              </span>
              <span className="max-md:col-span-2">
                <OrderActionLink order={order} className="w-full" />
              </span>
            </li>
          );
        })}
      </ul>
      {total !== undefined ? (
        <p className="border-t border-line px-5 py-4 text-sm text-ink-soft">
          {formatNumber(orders.length)} dari {formatNumber(total)} pesanan
        </p>
      ) : null}
    </div>
  );
}
