import Link from "next/link";
import type { ReactNode } from "react";
import type { OrderView } from "@/application/order/order-repository";
import {
  ORDER_STATUS_LABELS,
  OrderStatusBadge,
} from "@/components/order/order-status-badge";
import { formatDateTime, formatRupiah } from "@/components/ui/format";
import { CheckIcon, ChevronRightIcon } from "@/components/ui/icons";
import { adminOrderPath } from "@/config/routes";
import { amountDueIdr } from "@/domain/order/payment";

/** Pesanan · Pelanggan · Paket · Nominal · Bukti · Status (header and rows share it). */
const ROW_GRID =
  "md:grid md:grid-cols-[150px_minmax(0,2fr)_minmax(0,0.7fr)_minmax(0,1fr)_56px_minmax(170px,1.1fr)_16px] md:items-center md:gap-4";

/**
 * Dense, scannable order list: one row per order, the whole row opens it. On phones the
 * columns fold into two short lines.
 */
export function OrderTable({
  orders,
  empty,
}: {
  readonly orders: readonly OrderView[];
  readonly empty: ReactNode;
}) {
  if (orders.length === 0) {
    return (
      <div className="px-4 py-10 text-center text-sm text-ink-soft">
        {empty}
      </div>
    );
  }
  return (
    <div>
      <div
        aria-hidden="true"
        className={`hidden border-b-2 border-ink px-4 py-2 text-xs font-semibold tracking-wide text-ink-soft uppercase ${ROW_GRID}`}
      >
        <span>Pesanan</span>
        <span>Pelanggan</span>
        <span>Paket</span>
        <span className="text-right">Nominal</span>
        <span>Bukti</span>
        <span>Status</span>
        <span />
      </div>
      <ul aria-label="Daftar pesanan" className="divide-y divide-line">
        {orders.map((order) => {
          const name = order.customer.fullName || order.customer.email;
          const amount = formatRupiah(
            amountDueIdr(order.totalPriceIdr, order.uniqueCode),
          );
          return (
            <li key={order.id}>
              <Link
                href={adminOrderPath(order.id)}
                aria-label={`Pesanan ${order.id.slice(0, 8)}: ${name}, paket ${order.package.name}, ${amount}, status ${ORDER_STATUS_LABELS[order.status]}${order.payment ? ", bukti pembayaran ada" : ""}`}
                className={`group flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3 transition-colors duration-150 hover:bg-gold-soft ${ROW_GRID}`}
              >
                <span className="min-w-0 max-md:order-2 max-md:basis-full">
                  <span className="font-mono text-xs font-semibold text-ink">
                    #{order.id.slice(0, 8)}
                  </span>
                  <span className="block whitespace-nowrap text-xs text-ink-soft">
                    {formatDateTime(order.createdAt)}
                  </span>
                </span>
                <span className="min-w-0 flex-1 max-md:order-1">
                  <span className="block truncate text-sm font-semibold text-ink">
                    {name}
                  </span>
                  <span className="block truncate text-xs text-ink-soft">
                    {order.customer.email}
                  </span>
                </span>
                <span className="text-sm text-ink max-md:order-3">
                  {order.package.name}
                </span>
                <span className="text-sm font-semibold text-ink tabular-nums max-md:order-3 md:text-right">
                  {amount}
                </span>
                <span className="text-sm max-md:hidden">
                  {order.payment ? (
                    <span className="inline-flex items-center gap-1 text-success">
                      <CheckIcon size={14} />
                      Ada
                    </span>
                  ) : (
                    <span className="text-ink-soft">—</span>
                  )}
                </span>
                <span className="max-md:order-1">
                  <OrderStatusBadge status={order.status} />
                </span>
                <span className="text-ink-soft transition-transform duration-150 group-hover:translate-x-0.5 max-md:hidden">
                  <ChevronRightIcon />
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
