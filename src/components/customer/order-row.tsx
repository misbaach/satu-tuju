import Link from "next/link";
import { OrderStatusBadge } from "@/components/order/order-status-badge";
import { BUTTON_CLASSES } from "@/components/ui/button-styles";
import { formatDateTime, formatRupiah } from "@/components/ui/format";
import { customerInvitationPath, customerOrderPath } from "@/config/routes";
import type { OrderStatus } from "@/domain/order/order-status";

/** The fields both the overview projection and a full order can provide. */
export interface OrderRowData {
  readonly id: string;
  readonly status: OrderStatus;
  readonly createdAt: string;
  readonly totalPriceIdr: number;
  readonly packageName: string;
  readonly invitationId: string | null;
}

function actionLabel(status: OrderStatus): string {
  if (status === "awaiting_payment") return "Lanjut bayar";
  if (status === "awaiting_verification") return "Cek pembayaran";
  return "Lihat pesanan";
}

/** One order in a divided list, not a card of its own. */
export function OrderRow({ order }: { readonly order: OrderRowData }) {
  const awaiting =
    order.status === "awaiting_payment" ||
    order.status === "awaiting_verification";
  return (
    <li className="px-4 py-4 sm:px-5">
      <div className="flex flex-col gap-3 sm:grid sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:items-center sm:gap-5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-semibold text-ink">Paket {order.packageName}</p>
            <OrderStatusBadge status={order.status} />
          </div>
          <p className="mt-0.5 text-xs text-ink-soft">
            #{order.id.slice(0, 8)} Â· {formatDateTime(order.createdAt)}
          </p>
        </div>
        <p className="text-sm font-semibold text-ink tabular-nums sm:text-right">
          {formatRupiah(order.totalPriceIdr)}
        </p>
        <div className="flex flex-wrap gap-2">
          <Link
            href={customerOrderPath(order.id)}
            prefetch
            className={
              awaiting ? BUTTON_CLASSES.primary : BUTTON_CLASSES.secondary
            }
          >
            {actionLabel(order.status)}
          </Link>
          {order.invitationId ? (
            <Link
              href={customerInvitationPath(order.invitationId)}
              prefetch
              className={
                awaiting ? BUTTON_CLASSES.secondary : BUTTON_CLASSES.primary
              }
            >
              Kelola undangan
            </Link>
          ) : null}
        </div>
      </div>
    </li>
  );
}
