/**
 * Invitations are made by the team: the customer's data is entered from the admin console.
 * Mirrors the `invitation_production` enum in the database.
 */
export const PRODUCTION_STATUSES = [
  "awaiting_brief",
  "in_production",
  "awaiting_approval",
  "revision_requested",
  "approved",
] as const;
export type ProductionStatus = (typeof PRODUCTION_STATUSES)[number];

export function isProductionStatus(value: string): value is ProductionStatus {
  return (PRODUCTION_STATUSES as readonly string[]).includes(value);
}
