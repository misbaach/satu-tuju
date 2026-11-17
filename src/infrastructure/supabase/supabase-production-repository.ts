import {
  type EventRsvp,
  type GuestStats,
  type InvitationProductionRepository,
  PRODUCTION_PAGE_SIZE,
  type ProductionQueueQuery,
  type ProductionRecord,
} from "@/application/invitation/invitation-production-service";
import type { InvitationBrief } from "@/domain/invitation/brief";
import type { LinkMode } from "@/domain/invitation/invitation-link";
import {
  PRODUCTION_STATUSES,
  type ProductionStatus,
} from "@/domain/invitation/production";
import type { Json } from "./database.types";
import { failure } from "./failure";
import type { AppSupabaseClient } from "./server-client";

// One round trip: the order, its package and the customer are embedded.
const PRODUCTION_SELECT = `
  id, slug, link_mode, owner_id, production_status, brief, brief_submitted_at, revision_note,
  review_requested_at, approved_at, published_at, created_at, active_until,
  theme:draft_layout->root->props,
  cover_title,
  order:orders!invitations_order_owner_fkey (
    id, theme_code, total_blast_quota,
    customer:profiles!orders_customer_id_fkey (full_name, email),
    package:packages!orders_package_id_fkey (name, includes_photos, includes_advanced_media, max_photos, feature_keys)
  )
`;

export class SupabaseProductionRepository
  implements InvitationProductionRepository
{
  private readonly finds = new Map<string, Promise<ProductionRecord | null>>();

  constructor(private readonly supabase: AppSupabaseClient) {}

  private select() {
    return this.supabase.from("invitations").select(PRODUCTION_SELECT);
  }

  async find(id: string): Promise<ProductionRecord | null> {
    const cached = this.finds.get(id);
    if (cached) {
      return cached;
    }
    const request = this.findUncached(id);
    this.finds.set(id, request);
    return request;
  }

  async findBySlug(slug: string): Promise<ProductionRecord | null> {
    const { data, error } = await this.select().eq("slug", slug).maybeSingle();
    if (error) {
      throw failure(`memuat undangan ${slug}`, error.message, error);
    }
    return data ? toRecord(data) : null;
  }

  async renameSlug(id: string, slug: string): Promise<"updated" | "taken"> {
    const { error } = await this.supabase
      .from("invitations")
      .update({ slug })
      .eq("id", id);
    if (error?.code === "23505") {
      return "taken";
    }
    if (error) {
      throw failure("mengubah link undangan", error.message, error);
    }
    this.finds.delete(id);
    return "updated";
  }

  private async findUncached(id: string): Promise<ProductionRecord | null> {
    const { data, error } = await this.select().eq("id", id).maybeSingle();
    if (error) {
      throw failure(`memuat undangan ${id}`, error.message, error);
    }
    return data ? toRecord(data) : null;
  }

  async list(query: ProductionQueueQuery): Promise<{
    readonly invitations: readonly ProductionRecord[];
    readonly total: number;
  }> {
    let request = this.supabase
      .from("invitations")
      .select(PRODUCTION_SELECT, { count: "exact" })
      .neq("status", "archived");
    if (query.status) {
      request = request.eq("production_status", query.status);
    }
    const text = query.search?.replace(/[^\p{L}\p{N}@._ -]/gu, "").trim();
    if (text) {
      const owners = await this.findCustomerIds(text);
      request = request.or(
        [
          `slug.ilike.%${text}%`,
          ...(owners.length > 0 ? [`owner_id.in.(${owners.join(",")})`] : []),
        ].join(","),
      );
    }
    // Work queues are first come, first served; finished ones show the latest first.
    request =
      query.status === "approved"
        ? request.order("approved_at", { ascending: false })
        : request.order("created_at", { ascending: true });
    const page = Math.max(1, query.page ?? 1);
    const from = (page - 1) * PRODUCTION_PAGE_SIZE;
    const { data, error, count } = await request.range(
      from,
      from + PRODUCTION_PAGE_SIZE - 1,
    );
    if (error) {
      throw failure("memuat antrean undangan", error.message, error);
    }
    return { invitations: data.map(toRecord), total: count ?? 0 };
  }

  async countByStatus(): Promise<Readonly<Record<ProductionStatus, number>>> {
    const { data, error } = await this.supabase.rpc("production_status_counts");
    if (error) {
      throw failure("menghitung undangan", error.message, error);
    }
    const counts = Object.fromEntries(
      PRODUCTION_STATUSES.map((status) => [status, 0]),
    ) as Record<ProductionStatus, number>;
    for (const row of data) {
      counts[row.status] = row.total;
    }
    return counts;
  }

  async rsvpSummary(id: string): Promise<{
    readonly stats: GuestStats;
    readonly events: readonly EventRsvp[];
  }> {
    const { data, error } = await this.supabase
      .rpc("invitation_rsvp_summary", { p_invitation_id: id })
      .single();
    if (error) {
      throw failure("menghitung RSVP", error.message, error);
    }
    const events: readonly unknown[] = Array.isArray(data.events)
      ? data.events
      : [];
    return {
      stats: {
        total: data.total,
        opened: data.opened,
        attending: data.attending,
        notAttending: data.not_attending,
        extraPax: data.extra_pax,
      },
      events: events.map((row) => {
        const record = row as {
          readonly title?: unknown;
          readonly guests?: unknown;
          readonly pax?: unknown;
        };
        return {
          title: String(record.title ?? ""),
          guests: Number(record.guests ?? 0),
          pax: Number(record.pax ?? 0),
        };
      }),
    };
  }

  async saveBriefAsTeam(id: string, brief: InvitationBrief): Promise<void> {
    const { error } = await this.supabase.rpc("save_invitation_brief", {
      p_invitation_id: id,
      p_brief: brief as unknown as Json,
    });
    if (error) {
      throw failure("menyimpan data undangan", error.message, error);
    }
  }

  /** Customers whose name or email contains the text (admins can read all profiles). */
  private async findCustomerIds(text: string): Promise<string[]> {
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
}

interface ProductionRow {
  id: string;
  slug: string;
  link_mode: LinkMode;
  owner_id: string;
  production_status: ProductionStatus;
  brief: unknown;
  brief_submitted_at: string | null;
  revision_note: string | null;
  review_requested_at: string | null;
  approved_at: string | null;
  published_at: string | null;
  created_at: string;
  active_until: string | null;
  theme: unknown;
  cover_title: unknown;
  order: {
    id: string;
    theme_code: string | null;
    total_blast_quota: number;
    customer: { full_name: string; email: string };
    package: {
      name: string;
      includes_photos: boolean;
      includes_advanced_media: boolean;
      max_photos: number | null;
      feature_keys: string[];
    };
  };
}

function toRecord(row: ProductionRow): ProductionRecord {
  return {
    id: row.id,
    slug: row.slug,
    linkMode: row.link_mode,
    ownerId: row.owner_id,
    status: row.production_status,
    brief: row.brief ?? null,
    briefSubmittedAt: row.brief_submitted_at,
    revisionNote: row.revision_note,
    reviewRequestedAt: row.review_requested_at,
    approvedAt: row.approved_at,
    publishedAt: row.published_at,
    createdAt: row.created_at,
    activeUntil: row.active_until,
    theme: row.theme ?? null,
    coverTitle: typeof row.cover_title === "string" ? row.cover_title : null,
    order: {
      id: row.order.id,
      themeCode: row.order.theme_code,
      packageName: row.order.package.name,
      includesPhotos: row.order.package.includes_photos,
      includesAdvancedMedia: row.order.package.includes_advanced_media,
      maxPhotos: row.order.package.max_photos,
      featureKeys: row.order.package.feature_keys,
      blastQuota: row.order.total_blast_quota,
      customer: {
        fullName: row.order.customer.full_name,
        email: row.order.customer.email,
      },
    },
  };
}
