import type { ProductionStatus } from "@/domain/invitation/production";

/** From the team's point of view: what is the invitation waiting for? */
export const PRODUCTION_STATUS_LABELS: Readonly<
  Record<ProductionStatus, string>
> = {
  awaiting_brief: "Menunggu data",
  in_production: "Perlu dikerjakan",
  revision_requested: "Revisi diminta",
  awaiting_approval: "Menunggu persetujuan",
  approved: "Tayang",
};

/** The same states phrased for the customer who is waiting for the team. */
const CUSTOMER_STATUS_LABELS: Readonly<Record<ProductionStatus, string>> = {
  awaiting_brief: "Menunggu datamu",
  in_production: "Sedang disusun tim",
  revision_requested: "Sedang diperbaiki tim",
  awaiting_approval: "Siap kamu cek",
  approved: "Tayang",
};

const STATUS_CLASSES: Readonly<Record<ProductionStatus, string>> = {
  awaiting_brief: "bg-muted text-ink-soft",
  in_production: "bg-status-warn-soft text-[#8a5a00]",
  revision_requested: "bg-status-move-soft text-[#5b3fb3]",
  awaiting_approval: "bg-status-info-soft text-[#0b5d8a]",
  approved: "bg-status-ok-pale text-success",
};

/** The status as the customer reads it ("Menunggu datamu", "Sedang disusun tim", ...). */
export function customerStatusLabel(status: ProductionStatus): string {
  return CUSTOMER_STATUS_LABELS[status];
}

/** Decorative dot in the status colour; the label always carries the meaning. */
export const PRODUCTION_STATUS_DOT: Readonly<Record<ProductionStatus, string>> =
  {
    awaiting_brief: "bg-ink-soft",
    in_production: "bg-status-warn",
    revision_requested: "bg-status-move",
    awaiting_approval: "bg-status-info",
    approved: "bg-status-ok",
  };

export function ProductionStatusBadge({
  status,
  audience = "team",
}: {
  readonly status: ProductionStatus;
  /** Customers see "Disusun tim" instead of the team's "Perlu dikerjakan". */
  readonly audience?: "team" | "customer";
}) {
  const label =
    audience === "customer"
      ? CUSTOMER_STATUS_LABELS[status]
      : PRODUCTION_STATUS_LABELS[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-sm font-medium ${STATUS_CLASSES[status]}`}
    >
      <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
      {label}
    </span>
  );
}
