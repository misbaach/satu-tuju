import type { OrderStatus } from "@/domain/order/order-status";

export const ORDER_STATUS_LABELS: Readonly<Record<OrderStatus, string>> = {
  awaiting_payment: "Menunggu pembayaran",
  awaiting_verification: "Menunggu verifikasi",
  paid: "Lunas",
  in_progress: "Diproses",
  completed: "Selesai",
};

/** Soft fill, coloured text (see the admin mockups); the label carries the meaning. */
export const ORDER_STATUS_PILL: Readonly<Record<OrderStatus, string>> = {
  awaiting_payment: "bg-status-warn-soft text-[#8a5a00]",
  awaiting_verification: "bg-status-info-soft text-[#0b5d8a]",
  paid: "bg-status-ok-pale text-success",
  in_progress: "bg-status-move-soft text-[#5b3fb3]",
  completed: "bg-muted text-ink-soft",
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
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-sm font-medium ${ORDER_STATUS_PILL[status]}`}
    >
      <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
      {ORDER_STATUS_LABELS[status]}
    </span>
  );
}
