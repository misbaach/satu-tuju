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
  awaiting_brief: "Menunggu data",
  in_production: "Sedang disusun tim",
  revision_requested: "Sedang diperbaiki tim",
  awaiting_approval: "Siap kamu cek",
  approved: "Tayang",
};

const STATUS_CLASSES: Readonly<Record<ProductionStatus, string>> = {
  awaiting_brief: "bg-muted text-ink",
  in_production: "bg-status-warn-soft text-ink",
  revision_requested: "bg-status-move-soft text-ink",
  awaiting_approval: "bg-status-info-soft text-ink",
  approved: "bg-status-ok-soft text-ink",
};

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
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border-2 border-ink px-2.5 py-0.5 text-xs font-semibold ${STATUS_CLASSES[status]}`}
    >
      <span
        aria-hidden="true"
        className={`size-1.5 rounded-full ${PRODUCTION_STATUS_DOT[status]}`}
      />
      {label}
    </span>
  );
}
