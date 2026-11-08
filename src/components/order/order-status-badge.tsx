import type { OrderStatus } from "@/domain/order/order-status";

export const ORDER_STATUS_LABELS: Readonly<Record<OrderStatus, string>> = {
  awaiting_payment: "Menunggu pembayaran",
  awaiting_verification: "Menunggu verifikasi",
  paid: "Lunas",
  in_progress: "Diproses",
  completed: "Selesai",
};

const STATUS_CLASSES: Readonly<Record<OrderStatus, string>> = {
  awaiting_payment: "bg-status-warn-soft text-ink",
  awaiting_verification: "bg-status-info-soft text-ink",
  paid: "bg-status-ok-soft text-ink",
  in_progress: "bg-status-move-soft text-ink",
  completed: "bg-muted text-ink",
};

/** Decorative dot in the status colour; the label always carries the meaning. */
export const ORDER_STATUS_DOT: Readonly<Record<OrderStatus, string>> = {
  awaiting_payment: "bg-status-warn",
  awaiting_verification: "bg-status-info",
  paid: "bg-status-ok",
  in_progress: "bg-status-move",
  completed: "bg-ink-soft",
};

export function OrderStatusBadge({ status }: { readonly status: OrderStatus }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border-2 border-ink px-2.5 py-0.5 text-xs font-semibold ${STATUS_CLASSES[status]}`}
    >
      <span
        aria-hidden="true"
        className={`size-1.5 rounded-full ${ORDER_STATUS_DOT[status]}`}
      />
      {ORDER_STATUS_LABELS[status]}
    </span>
  );
}
