import type {
  AdminOverview,
  OrderablePackageOption,
  OrderablePackageRepository,
  OrderListQuery,
  OrderPage,
  OrderRepository,
  OrderView,
  OwnOrderSummaryPage,
} from "@/application/order/order-repository";
import { PRODUCTION_STATUSES } from "@/domain/invitation/production";
import type { OrderAddon, OrderDraft } from "@/domain/order/order-draft";
import { ORDER_STATUSES, type OrderStatus } from "@/domain/order/order-status";
import type { Database } from "./database.types";
import { failure } from "./failure";
import type { AppSupabaseClient } from "./server-client";

type AddonRow = Database["public"]["Tables"]["order_addons"]["Row"];

// One round trip per order list: customer, package, add-ons and invitation are embedded.
const ORDER_SELECT = `
  id, status, created_at, verified_at, total_blast_quota, total_price_idr,
  unique_code, payment_proof_path, proof_submitted_at, theme_code,
  customer:profiles!orders_customer_id_fkey (id, email, full_name),
  package:packages!orders_package_id_fkey (code, name, price_idr),
  order_addons (type, blast_amount, customization_notes, price_idr),
  invitations!invitations_order_owner_fkey (id, slug, music_path)
`;

/** The customer overview needs no customer profile, add-ons, payment, or music. */
const OWN_ORDER_SUMMARY_SELECT = `
  id, status, created_at, total_price_idr,
  package:packages!orders_package_id_fkey (name),
  invitations!invitations_order_owner_fkey (id, slug, cover_title, published_at, production_status)
`;

function toAddon(
  row: Pick<
    AddonRow,
    "type" | "blast_amount" | "customization_notes" | "price_idr"
  >,
): OrderAddon {
  return row.type === "blast_quota"
    ? {
        type: "blast_quota",
        blastAmount: row.blast_amount ?? 0,
        priceIdr: row.price_idr,
      }
    : {
        type: "customization",
        notes: row.customization_notes ?? "",
        priceIdr: row.price_idr,
      };
}

function toAddonParam(addon: OrderAddon) {
  return addon.type === "blast_quota"
    ? {
        type: addon.type,
        blast_amount: addon.blastAmount,
        price_idr: addon.priceIdr,
      }
    : {
        type: addon.type,
        customization_notes: addon.notes,
        price_idr: addon.priceIdr,
      };
}

export class SupabaseOrderRepository implements OrderRepository {
  constructor(private readonly supabase: AppSupabaseClient) {}

  async create(customerId: string, draft: OrderDraft): Promise<string> {
    const { data, error } = await this.supabase.rpc("create_order", {
      p_customer_id: customerId,
      p_package_id: draft.packageId,
      p_total_blast_quota: draft.totalBlastQuota,
      p_total_price_idr: draft.totalPriceIdr,
      p_addons: draft.addons.map(toAddonParam),
    });
    if (error) {
      throw failure("mencatat pesanan", error.message, error);
    }
    return data;
  }

  async findById(id: string): Promise<OrderView | null> {
    const { data, error } = await this.supabase
      .from("orders")
      .select(ORDER_SELECT)
      .eq("id", id)
      .maybeSingle();
    if (error) {
      throw failure(`memuat pesanan ${id}`, error.message, error);
    }
    return data ? toOrderView(data) : null;
  }

  async list(query: OrderListQuery): Promise<OrderPage> {
    const from = (query.page - 1) * query.pageSize;
    let request = this.supabase
      .from("orders")
      .select(ORDER_SELECT, { count: "exact" })
      .order("created_at", { ascending: false })
      .range(from, from + query.pageSize - 1);
    if (query.status) {
      request = request.eq("status", query.status);
    }
    if (query.statuses && query.statuses.length > 0) {
      request = request.in("status", [...query.statuses]);
    }
    if (query.customerId) {
      request = request.eq("customer_id", query.customerId);
    }
    if (query.proof === "with") {
      request = request.not("payment_proof_path", "is", null);
    } else if (query.proof === "without") {
      request = request.is("payment_proof_path", null);
    }
    if (query.packageCode) {
      const packageId = await this.findPackageId(query.packageCode);
      if (!packageId) {
        return { orders: [], total: 0 };
      }
      request = request.eq("package_id", packageId);
    }
    if (query.search) {
      const customerIds = await this.findCustomerIds(query.search);
      if (customerIds.length === 0) {
        return { orders: [], total: 0 };
      }
      request = request.in("customer_id", customerIds);
    }
    const { data, error, count } = await request;
    if (error) {
      throw failure("memuat daftar pesanan", error.message, error);
    }
    return { orders: data.map(toOrderView), total: count ?? data.length };
  }

  private async findPackageId(code: string): Promise<string | null> {
    const { data, error } = await this.supabase
      .from("packages")
      .select("id")
      .eq("code", code)
      .maybeSingle();
    if (error) {
      throw failure("mencari paket", error.message, error);
    }
    return data?.id ?? null;
  }

  async listOwnSummaries(
    customerId: string,
    limit: number,
  ): Promise<OwnOrderSummaryPage> {
    const { data, error, count } = await this.supabase
      .from("orders")
      .select(OWN_ORDER_SUMMARY_SELECT, { count: "exact" })
      .eq("customer_id", customerId)
      .order("created_at", { ascending: false })
      .limit(limit);
    if (error) {
      throw failure("memuat ringkasan pesanan", error.message, error);
    }
    return {
      orders: data.map((row) => {
        const invitation = row.invitations[0];
        return {
          id: row.id,
          status: row.status,
          createdAt: row.created_at,
          totalPriceIdr: row.total_price_idr,
          packageName: row.package.name,
          invitationId: invitation?.id ?? null,
          invitation: invitation
            ? {
                id: invitation.id,
                slug: invitation.slug,
                coverTitle: invitation.cover_title,
                publishedAt: invitation.published_at,
                productionStatus: invitation.production_status,
              }
            : null,
        };
      }),
      total: count ?? data.length,
    };
  }

  async countByStatus(): Promise<Readonly<Record<OrderStatus, number>>> {
    const { data, error } = await this.supabase.rpc("order_status_counts");
    if (error) {
      throw failure("menghitung pesanan", error.message, error);
    }
    const counts = Object.fromEntries(
      ORDER_STATUSES.map((status) => [status, 0]),
    ) as Record<OrderStatus, number>;
    for (const row of data) {
      counts[row.status] = row.total;
    }
    return counts;
  }

  /** Customers whose name or email contains the text (admins can read all profiles). */
  private async findCustomerIds(search: string): Promise<string[]> {
    // Characters with a meaning in PostgREST filters are dropped.
    const text = search.replace(/[^\p{L}\p{N}@._ -]/gu, "").trim();
    if (!text) return [];
    const { data, error } = await this.supabase
      .from("profiles")
      .select("id")
      .or(`full_name.ilike.%${text}%,email.ilike.%${text}%`)
      .limit(200);
    if (error) {
      throw failure("mencari customer", error.message, error);
    }
    return data.map((row) => row.id);
  }

  async overview(): Promise<AdminOverview> {
    const { data, error } = await this.supabase.rpc("admin_overview").single();
    if (error) {
      throw failure("memuat ringkasan", error.message, error);
    }
    return {
      ordersThisMonth: data.orders_this_month,
      revenueThisMonthIdr: data.revenue_this_month,
      publishedInvitations: data.published_invitations,
      customers: data.customers,
      orderCounts: countsFrom(data.order_counts, ORDER_STATUSES),
      productionCounts: countsFrom(data.production_counts, PRODUCTION_STATUSES),
    };
  }

  async setStatus(id: string, status: OrderStatus): Promise<void> {
    const { error } = await this.supabase.rpc("set_order_status", {
      p_order_id: id,
      p_status: status,
    });
    if (error) {
      throw failure(`mengubah status pesanan ${id}`, error.message, error);
    }
  }
}

function toOrderView(row: {
  id: string;
  status: OrderStatus;
  created_at: string;
  verified_at: string | null;
  total_blast_quota: number;
  total_price_idr: number;
  unique_code: number | null;
  theme_code: string | null;
  payment_proof_path: string | null;
  proof_submitted_at: string | null;
  customer: { id: string; email: string; full_name: string };
  package: { code: string; name: string; price_idr: number };
  order_addons: Pick<
    AddonRow,
    "type" | "blast_amount" | "customization_notes" | "price_idr"
  >[];
  invitations: { id: string; slug: string; music_path: string | null }[];
}): OrderView {
  return {
    id: row.id,
    status: row.status,
    createdAt: row.created_at,
    verifiedAt: row.verified_at,
    customer: {
      id: row.customer.id,
      email: row.customer.email,
      fullName: row.customer.full_name,
    },
    package: {
      code: row.package.code,
      name: row.package.name,
      priceIdr: row.package.price_idr,
    },
    totalBlastQuota: row.total_blast_quota,
    totalPriceIdr: row.total_price_idr,
    uniqueCode: row.unique_code,
    themeCode: row.theme_code,
    payment: row.payment_proof_path
      ? {
          proofPath: row.payment_proof_path,
          submittedAt: row.proof_submitted_at ?? row.created_at,
        }
      : null,
    addons: row.order_addons.map(toAddon),
    invitation: row.invitations[0]
      ? {
          id: row.invitations[0].id,
          slug: row.invitations[0].slug,
          musicPath: row.invitations[0].music_path,
        }
      : null,
  };
}

export class SupabaseOrderablePackageRepository
  implements OrderablePackageRepository
{
  constructor(private readonly supabase: AppSupabaseClient) {}

  private activePackages() {
    return this.supabase
      .from("packages")
      .select(
        "id, code, name, price_idr, blast_quota, link_mode, self_checkout",
      )
      .eq("is_active", true);
  }

  async listActive(): Promise<readonly OrderablePackageOption[]> {
    const { data, error } = await this.activePackages().order("sort_order");
    if (error) {
      throw failure("memuat daftar paket", error.message, error);
    }
    return data.map(toPackageOption);
  }

  async findActiveById(id: string): Promise<OrderablePackageOption | null> {
    const { data, error } = await this.activePackages()
      .eq("id", id)
      .maybeSingle();
    if (error) {
      throw failure(`memuat paket ${id}`, error.message, error);
    }
    return data ? toPackageOption(data) : null;
  }
}

function toPackageOption(row: {
  id: string;
  code: string;
  name: string;
  price_idr: number;
  blast_quota: number;
  link_mode: "public" | "per_guest";
  self_checkout: boolean;
}): OrderablePackageOption {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    priceIdr: row.price_idr,
    blastQuota: row.blast_quota,
    linkMode: row.link_mode,
    selfCheckout: row.self_checkout,
  };
}

/** JSON object of status -> count, with every known status defaulting to 0. */
function countsFrom<T extends string>(
  value: unknown,
  statuses: readonly T[],
): Record<T, number> {
  const counts = Object.fromEntries(
    statuses.map((status) => [status, 0]),
  ) as Record<T, number>;
  if (typeof value !== "object" || value === null) return counts;
  const rows = value as Record<string, unknown>;
  for (const status of statuses) {
    const count = Number(rows[status]);
    if (Number.isFinite(count)) counts[status] = count;
  }
  return counts;
}
