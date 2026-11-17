import type { ProductionStatus } from "@/domain/invitation/production";
import type {
  OrderAddon,
  OrderablePackage,
  OrderDraft,
} from "@/domain/order/order-draft";
import type { OrderStatus } from "@/domain/order/order-status";

export interface OrderView {
  readonly id: string;
  readonly status: OrderStatus;
  readonly createdAt: string;
  readonly verifiedAt: string | null;
  readonly customer: {
    readonly id: string;
    readonly email: string;
    readonly fullName: string;
  };
  readonly package: {
    readonly code: string;
    readonly name: string;
    readonly priceIdr: number;
  };
  readonly totalBlastQuota: number;
  readonly totalPriceIdr: number;
  /** The theme the customer chose at checkout; null for orders recorded by an admin. */
  readonly themeCode: string | null;
  /** Added to the transfer amount (Rp 1–999); null for orders recorded by an admin. */
  readonly uniqueCode: number | null;
  /** The customer's transfer proof, once uploaded. */
  readonly payment: {
    /** Object name in the private payment-proofs bucket. */
    readonly proofPath: string;
    readonly submittedAt: string;
  } | null;
  readonly addons: readonly OrderAddon[];
  /** Created when the payment is verified. */
  readonly invitation: {
    readonly id: string;
    readonly slug: string;
    /** Background music set by an admin. */
    readonly musicPath: string | null;
  } | null;
}

/** The invitation attached to the customer's order, for "Undangan saya". */
export interface OwnInvitationSummary {
  readonly id: string;
  readonly slug: string;
  readonly coverTitle: string | null;
  readonly publishedAt: string | null;
  readonly productionStatus: ProductionStatus;
}

/** The compact order shape used by the customer's overview, without add-ons or customer data. */
export interface OwnOrderSummary {
  readonly id: string;
  readonly status: OrderStatus;
  readonly createdAt: string;
  readonly totalPriceIdr: number;
  readonly packageName: string;
  readonly invitationId: string | null;
  readonly invitation: OwnInvitationSummary | null;
}

export interface OwnOrderSummaryPage {
  readonly orders: readonly OwnOrderSummary[];
  readonly total: number;
}

export interface OrderListQuery {
  readonly status?: OrderStatus;
  /** Several statuses at once (the admin overview queues). */
  readonly statuses?: readonly OrderStatus[];
  /** Restricts the list to one customer (in addition to RLS). */
  readonly customerId?: string;
  /** Part of the customer's name or email. */
  readonly search?: string;
  /** Only orders of this package ("basic_full_motion"). */
  readonly packageCode?: string;
  /** With a transfer proof uploaded, or without one. */
  readonly proof?: OrderProofFilter;
  readonly page: number;
  readonly pageSize: number;
}

export const ORDER_PROOF_FILTERS = ["with", "without"] as const;
export type OrderProofFilter = (typeof ORDER_PROOF_FILTERS)[number];

export interface OrderPage {
  readonly orders: readonly OrderView[];
  readonly total: number;
}

/** Admin "Ringkasan": this month in Indonesian time. */
export interface AdminOverview {
  readonly ordersThisMonth: number;
  /** Verified transfers, unique codes included. */
  readonly revenueThisMonthIdr: number;
  readonly publishedInvitations: number;
  readonly customers: number;
  /** Order status counts, returned with the overview. */
  readonly orderCounts: Readonly<Record<OrderStatus, number>>;
  /** Invitation production counts, returned with the overview. */
  readonly productionCounts: Readonly<Record<ProductionStatus, number>>;
}

export interface OrderRepository {
  create(customerId: string, draft: OrderDraft): Promise<string>;
  findById(id: string): Promise<OrderView | null>;
  list(query: OrderListQuery): Promise<OrderPage>;
  /** Customer overview: the newest orders with only the columns it renders. */
  listOwnSummaries(
    customerId: string,
    limit: number,
  ): Promise<OwnOrderSummaryPage>;
  /** Number of orders per status (all customers; admin RLS). */
  countByStatus(): Promise<Readonly<Record<OrderStatus, number>>>;
  overview(): Promise<AdminOverview>;
  setStatus(id: string, status: OrderStatus): Promise<void>;
}

export interface OrderablePackageOption extends OrderablePackage {
  readonly code: string;
  readonly name: string;
  /** Customers can order it themselves; false: the team records the order. */
  readonly selfCheckout: boolean;
}

export interface OrderablePackageRepository {
  listActive(): Promise<readonly OrderablePackageOption[]>;
  findActiveById(id: string): Promise<OrderablePackageOption | null>;
}
