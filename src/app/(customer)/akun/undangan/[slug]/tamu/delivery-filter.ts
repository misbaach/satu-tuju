/**
 * "Semua" / "Belum" / "Terkirim" on the send list. A plain module (not "use client"), so
 * the server page reads the real values instead of a client reference.
 */
export type DeliveryFilter = "all" | "unsent" | "sent";

/** URL values of the filter (Indonesian, as the customer sees them). */
export const DELIVERY_PARAM: Readonly<Record<DeliveryFilter, string | null>> = {
  all: null,
  unsent: "belum",
  sent: "terkirim",
};

export function deliveryFrom(value: string | undefined): DeliveryFilter {
  if (value === "belum") return "unsent";
  if (value === "terkirim") return "sent";
  return "all";
}
