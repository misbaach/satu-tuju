import { DomainError } from "@/domain/shared/domain-error";

/** Mirrors the `order_status` enum in the database, in lifecycle order. */
export const ORDER_STATUSES = [
  "awaiting_payment",
  "awaiting_verification",
  "paid",
  "in_progress",
  "completed",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

/**
 * Manual payment flow: the customer pays outside the system and sends proof to the admin.
 * Admins may verify straight from "awaiting_payment" (proof sent over WhatsApp) and may send
 * an order back to "awaiting_payment" when the proof is rejected. Once paid, it only moves forward.
 */
const TRANSITIONS: Readonly<Record<OrderStatus, readonly OrderStatus[]>> = {
  awaiting_payment: ["awaiting_verification", "paid"],
  awaiting_verification: ["paid", "awaiting_payment"],
  paid: ["in_progress"],
  in_progress: ["completed"],
  completed: [],
};

export class InvalidOrderTransitionError extends DomainError {
  constructor(from: OrderStatus, to: OrderStatus) {
    super(
      "INVALID_ORDER_TRANSITION",
      `Status pesanan tidak bisa diubah dari "${from}" ke "${to}".`,
    );
  }
}

export function nextOrderStatuses(from: OrderStatus): readonly OrderStatus[] {
  return TRANSITIONS[from];
}

export function assertOrderTransition(
  from: OrderStatus,
  to: OrderStatus,
): void {
  if (!TRANSITIONS[from].includes(to)) {
    throw new InvalidOrderTransitionError(from, to);
  }
}

export function isOrderStatus(value: string): value is OrderStatus {
  return (ORDER_STATUSES as readonly string[]).includes(value);
}

/** Paid orders have an active blast quota and an invitation the customer can fill in. */
export function isOrderActive(status: OrderStatus): boolean {
  return (
    status === "paid" || status === "in_progress" || status === "completed"
  );
}
