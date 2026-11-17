import type { ProfileRepository } from "@/application/account/profile-repository";
import {
  type FieldErrors,
  toFieldErrors,
} from "@/application/shared/validation";
import { assertAdmin, isAdmin, type Profile } from "@/domain/account/profile";
import { buildOrderDraft, type OrderDraft } from "@/domain/order/order-draft";
import {
  assertOrderTransition,
  InvalidOrderTransitionError,
  type OrderStatus,
} from "@/domain/order/order-status";
import { DomainError } from "@/domain/shared/domain-error";
import { toOrderAddons } from "./order-addons";
import { type CreateOrderField, createOrderSchema } from "./order-input";
import type {
  AdminOverview,
  OrderablePackageOption,
  OrderablePackageRepository,
  OrderPage,
  OrderProofFilter,
  OrderRepository,
  OrderView,
} from "./order-repository";
import { agreedPackagePrice } from "./package-price";

export const ORDERS_PAGE_SIZE = 20;

export type CreateOrderOutcome =
  | {
      readonly kind: "invalid";
      readonly fieldErrors: FieldErrors<CreateOrderField>;
    }
  | { readonly kind: "created"; readonly orderId: string };

export type ChangeOrderStatusOutcome =
  | { readonly kind: "changed" }
  | { readonly kind: "not_found" }
  | { readonly kind: "invalid_transition"; readonly message: string };

/** Form field for each domain rule the order form can violate (prices are checked by the schema). */
const DOMAIN_ERROR_FIELDS: Readonly<Record<string, CreateOrderField>> = {
  INVALID_BLAST_ADDON: "blastAddonAmount",
  BLAST_ADDON_NOT_ALLOWED: "blastAddonAmount",
};

function invalid(field: CreateOrderField, message: string): CreateOrderOutcome {
  return { kind: "invalid", fieldErrors: { [field]: message } };
}

/** Turns a known domain rule violation into a field error; anything else is unexpected. */
function toInvalidOutcome(error: unknown): CreateOrderOutcome | null {
  if (!(error instanceof DomainError)) {
    return null;
  }
  const field = DOMAIN_ERROR_FIELDS[error.code];
  return field ? invalid(field, error.message) : null;
}

export class OrderService {
  constructor(
    private readonly orders: OrderRepository,
    private readonly packages: OrderablePackageRepository,
    private readonly profiles: ProfileRepository,
  ) {}

  listOrderablePackages(
    actor: Profile,
  ): Promise<readonly OrderablePackageOption[]> {
    assertAdmin(actor, "mencatat pesanan");
    return this.packages.listActive();
  }

  /** Packages shown on the customer's order page. */
  listPackages(): Promise<readonly OrderablePackageOption[]> {
    return this.packages.listActive();
  }

  async createOrder(
    actor: Profile,
    input: unknown,
  ): Promise<CreateOrderOutcome> {
    assertAdmin(actor, "mencatat pesanan");
    const parsed = createOrderSchema.safeParse(input);
    if (!parsed.success) {
      return { kind: "invalid", fieldErrors: toFieldErrors(parsed.error) };
    }
    const form = parsed.data;

    const [customer, pkg] = await Promise.all([
      this.profiles.findByEmail(form.customerEmail),
      this.packages.findActiveById(form.packageId),
    ]);
    if (!customer || customer.role !== "customer") {
      return invalid(
        "customerEmail",
        "Customer dengan email ini belum terdaftar. Minta customer daftar akun terlebih dahulu.",
      );
    }
    if (!pkg) {
      return invalid("packageId", "Paket tidak ditemukan atau sudah nonaktif.");
    }

    let draft: OrderDraft;
    try {
      draft = buildOrderDraft(
        { ...pkg, priceIdr: agreedPackagePrice(pkg, form.packagePriceIdr) },
        toOrderAddons(form),
      );
    } catch (error) {
      const outcome = toInvalidOutcome(error);
      if (outcome) {
        return outcome;
      }
      throw error;
    }

    const orderId = await this.orders.create(customer.id, draft);
    return { kind: "created", orderId };
  }

  async changeStatus(
    actor: Profile,
    orderId: string,
    target: OrderStatus,
  ): Promise<ChangeOrderStatusOutcome> {
    assertAdmin(actor, "mengubah status pesanan");
    const order = await this.orders.findById(orderId);
    if (!order) {
      return { kind: "not_found" };
    }
    try {
      assertOrderTransition(order.status, target);
    } catch (error) {
      if (error instanceof InvalidOrderTransitionError) {
        return { kind: "invalid_transition", message: error.message };
      }
      throw error;
    }
    await this.orders.setStatus(orderId, target);
    return { kind: "changed" };
  }

  listOrders(
    actor: Profile,
    filter: {
      readonly status?: OrderStatus;
      readonly statuses?: readonly OrderStatus[];
      readonly search?: string;
      readonly packageCode?: string;
      readonly proof?: OrderProofFilter;
      readonly page: number;
    },
  ): Promise<OrderPage> {
    assertAdmin(actor, "melihat semua pesanan");
    return this.orders.list({ ...filter, pageSize: ORDERS_PAGE_SIZE });
  }

  /** Counts for the status summary above the admin order list. */
  countOrdersByStatus(
    actor: Profile,
  ): Promise<Readonly<Record<OrderStatus, number>>> {
    assertAdmin(actor, "melihat semua pesanan");
    return this.orders.countByStatus();
  }

  overview(actor: Profile): Promise<AdminOverview> {
    assertAdmin(actor, "melihat ringkasan");
    return this.orders.overview();
  }

  /** "Riwayat Pesanan" for the signed-in customer. */
  listOwnOrders(
    actor: Profile,
    page: number,
    status?: OrderStatus,
  ): Promise<OrderPage> {
    return this.orders.list({
      customerId: actor.id,
      ...(status ? { status } : {}),
      page,
      pageSize: ORDERS_PAGE_SIZE,
    });
  }

  /** Counts for the customer's order tabs; RLS limits the RPC to their own orders. */
  countOwnOrdersByStatus(
    _actor: Profile,
  ): Promise<Readonly<Record<OrderStatus, number>>> {
    return this.orders.countByStatus();
  }

  /** The account overview, rendered from a lighter projection of the same orders. */
  listOwnOrderSummaries(actor: Profile, limit = ORDERS_PAGE_SIZE) {
    return this.orders.listOwnSummaries(actor.id, limit);
  }

  /** Admins see any order; customers only their own. */
  async getOrder(actor: Profile, orderId: string): Promise<OrderView | null> {
    const order = await this.orders.findById(orderId);
    if (!order) {
      return null;
    }
    return isAdmin(actor) || order.customer.id === actor.id ? order : null;
  }
}
