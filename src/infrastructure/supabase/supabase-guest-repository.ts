import type {
  GroupFields,
  GuestFields,
  GuestGroup,
  GuestListQuery,
  GuestPage,
  GuestPatch,
  GuestRepository,
  GuestStatus,
  GuestView,
  ManagedInvitation,
  ManagedInvitationRepository,
} from "@/application/guest/guest-repository";
import { groupRsvpFrom } from "@/domain/guest/group-rsvp";
import type { GuestRsvp } from "@/domain/guest/guest-response";
import type { Database } from "./database.types";
import { failure } from "./failure";
import type { AppSupabaseClient } from "./server-client";

const GUEST_COLUMNS =
  "id, name, phone_number, group_name, email, description, category, sort_code, event_titles, invitation_sent_at, open_count, last_opened_at, access_token, rsvp_status, rsvp_pax, rsvp_events, created_at";

/** More than any wedding; "Ekspor" reads the whole list at once. */
const EXPORT_LIMIT = 5000;

// Postgres "unique_violation": another group already has the name.
const UNIQUE_VIOLATION = "23505";

type GuestRow = Pick<
  Database["public"]["Tables"]["guests"]["Row"],
  | "id"
  | "name"
  | "phone_number"
  | "group_name"
  | "email"
  | "description"
  | "category"
  | "sort_code"
  | "event_titles"
  | "invitation_sent_at"
  | "open_count"
  | "last_opened_at"
  | "access_token"
  | "rsvp_status"
  | "rsvp_pax"
  | "rsvp_events"
  | "created_at"
>;

function toRow(fields: GuestFields) {
  return {
    name: fields.name,
    phone_number: fields.phoneNumber,
    group_name: fields.groupName,
    email: fields.email,
    description: fields.description,
    category: fields.category,
    sort_code: fields.sortCode,
  };
}

function toGuestView(row: GuestRow): GuestView {
  return {
    id: row.id,
    name: row.name,
    phoneNumber: row.phone_number,
    groupName: row.group_name,
    email: row.email,
    description: row.description,
    category: row.category,
    sortCode: row.sort_code,
    eventTitles: row.event_titles,
    invitationSentAt: row.invitation_sent_at,
    openCount: row.open_count,
    lastOpenedAt: row.last_opened_at,
    accessToken: row.access_token,
    rsvp: row.rsvp_status
      ? { status: row.rsvp_status, pax: row.rsvp_pax, events: row.rsvp_events }
      : null,
    createdAt: row.created_at,
  };
}

function toGroupRow(fields: GroupFields) {
  return {
    name: fields.name,
    description: fields.description,
    event_titles: fields.eventTitles ? [...fields.eventTitles] : null,
    primary_event_title: fields.primaryEventTitle,
    rsvp_settings:
      fields.rsvp as unknown as Database["public"]["Tables"]["guest_groups"]["Insert"]["rsvp_settings"],
  };
}

export class SupabaseGuestRepository implements GuestRepository {
  constructor(private readonly supabase: AppSupabaseClient) {}

  async list(invitationId: string, query: GuestListQuery): Promise<GuestPage> {
    const from = (query.page - 1) * query.pageSize;
    let request = this.supabase
      .from("guests")
      .select(GUEST_COLUMNS, { count: "exact" })
      .eq("invitation_id", invitationId)
      .order("name")
      .range(from, from + query.pageSize - 1);
    if (query.groupName) {
      request = request.eq("group_name", query.groupName);
    }
    if (query.category) {
      request = request.eq("category", query.category);
    }
    if (query.ids && query.ids.length > 0) {
      request = request.in("id", [...query.ids]);
    }
    if (query.delivery === "sent") {
      request = request.not("invitation_sent_at", "is", null);
    } else if (query.delivery === "unsent") {
      request = request.is("invitation_sent_at", null);
    }
    switch (query.status) {
      case "attending":
      case "not_attending":
        request = request.eq("rsvp_status", query.status);
        break;
      case "opened":
        request = request.is("rsvp_status", null).gt("open_count", 0);
        break;
      case "sent":
        request = request
          .is("rsvp_status", null)
          .eq("open_count", 0)
          .not("invitation_sent_at", "is", null);
        break;
      case "new":
        request = request
          .is("rsvp_status", null)
          .eq("open_count", 0)
          .is("invitation_sent_at", null);
        break;
      default:
        break;
    }
    if (query.search) {
      // Search text is pre-sanitised (no wildcards or separators), see toGuestSearch().
      const conditions = [
        `name.ilike.%${query.search.text}%`,
        `email.ilike.%${query.search.text}%`,
      ];
      if (query.search.phoneDigits) {
        conditions.push(`phone_number.like.%${query.search.phoneDigits}%`);
      }
      request = request.or(conditions.join(","));
    }

    const { data, error, count } = await request;
    if (error) {
      throw failure("memuat daftar tamu", error.message, error);
    }
    return { guests: data.map(toGuestView), total: count ?? data.length };
  }

  async listAll(invitationId: string): Promise<readonly GuestView[]> {
    const { data, error } = await this.supabase
      .from("guests")
      .select(GUEST_COLUMNS)
      .eq("invitation_id", invitationId)
      .order("group_name", { nullsFirst: false })
      .order("name")
      .limit(EXPORT_LIMIT);
    if (error) {
      throw failure("memuat daftar tamu", error.message, error);
    }
    return data.map(toGuestView);
  }

  async countSent(invitationId: string): Promise<number> {
    const { count, error } = await this.supabase
      .from("guests")
      .select("id", { count: "exact", head: true })
      .eq("invitation_id", invitationId)
      .not("invitation_sent_at", "is", null);
    if (error) {
      throw failure("menghitung tamu terkirim", error.message, error);
    }
    return count ?? 0;
  }

  async countAll(invitationId: string): Promise<number> {
    const { count, error } = await this.supabase
      .from("guests")
      .select("id", { count: "exact", head: true })
      .eq("invitation_id", invitationId);
    if (error) {
      throw failure("menghitung tamu", error.message, error);
    }
    return count ?? 0;
  }

  async countByStatus(
    invitationId: string,
  ): Promise<Readonly<Record<GuestStatus, number>>> {
    const base = () =>
      this.supabase
        .from("guests")
        .select("id", { count: "exact", head: true })
        .eq("invitation_id", invitationId);
    // The same buckets as the list's status filter (see list()).
    const results = await Promise.all([
      base()
        .is("rsvp_status", null)
        .eq("open_count", 0)
        .is("invitation_sent_at", null),
      base()
        .is("rsvp_status", null)
        .eq("open_count", 0)
        .not("invitation_sent_at", "is", null),
      base().is("rsvp_status", null).gt("open_count", 0),
      base().eq("rsvp_status", "attending"),
      base().eq("rsvp_status", "not_attending"),
    ]);
    const failed = results.find((result) => result.error);
    if (failed?.error) {
      throw failure(
        "menghitung status tamu",
        failed.error.message,
        failed.error,
      );
    }
    const [fresh, sent, opened, attending, notAttending] = results.map(
      (result) => result.count ?? 0,
    );
    return {
      new: fresh ?? 0,
      sent: sent ?? 0,
      opened: opened ?? 0,
      attending: attending ?? 0,
      not_attending: notAttending ?? 0,
    };
  }

  async listGroups(invitationId: string): Promise<readonly GuestGroup[]> {
    const { data, error } = await this.supabase.rpc("list_guest_groups", {
      p_invitation_id: invitationId,
    });
    if (error) {
      throw failure("memuat grup tamu", error.message, error);
    }
    return data.map((row) => ({
      id: row.id,
      name: row.group_name,
      description: row.description ?? null,
      eventTitles: row.event_titles ?? null,
      primaryEventTitle: row.primary_event_title ?? null,
      rsvp: groupRsvpFrom(row.rsvp_settings),
      guestCount: row.guest_count,
      attending: row.attending,
      notAttending: row.not_attending,
    }));
  }

  async listPhoneNumbers(
    invitationId: string,
  ): Promise<ReadonlyMap<string, string>> {
    const { data, error } = await this.supabase
      .from("guests")
      .select("id, phone_number")
      .eq("invitation_id", invitationId)
      .not("phone_number", "is", null);
    if (error) {
      throw failure("memeriksa nomor tamu", error.message, error);
    }
    return new Map(
      data.flatMap((row) =>
        row.phone_number ? [[row.phone_number, row.id]] : [],
      ),
    );
  }

  async listNames(invitationId: string): Promise<ReadonlySet<string>> {
    const { data, error } = await this.supabase
      .from("guests")
      .select("name")
      .eq("invitation_id", invitationId);
    if (error) {
      throw failure("memeriksa nama tamu", error.message, error);
    }
    return new Set(data.map((row) => row.name.toLowerCase()));
  }

  async insertMany(
    invitationId: string,
    guests: readonly GuestFields[],
  ): Promise<void> {
    const { error } = await this.supabase.from("guests").insert(
      guests.map((guest) => ({
        ...toRow(guest),
        invitation_id: invitationId,
      })),
    );
    if (error) {
      throw failure("menyimpan tamu", error.message, error);
    }
  }

  async update(
    invitationId: string,
    guestId: string,
    fields: GuestFields,
  ): Promise<boolean> {
    const { data, error } = await this.supabase
      .from("guests")
      .update(toRow(fields))
      .eq("id", guestId)
      .eq("invitation_id", invitationId)
      .select("id");
    if (error) {
      throw failure("mengubah tamu", error.message, error);
    }
    return data.length > 0;
  }

  async updateMany(
    invitationId: string,
    guestIds: readonly string[],
    patch: GuestPatch,
  ): Promise<number> {
    const { data, error } = await this.supabase
      .from("guests")
      .update({
        ...(patch.groupName !== undefined
          ? { group_name: patch.groupName }
          : {}),
        ...(patch.category ? { category: patch.category } : {}),
      })
      .eq("invitation_id", invitationId)
      .in("id", [...guestIds])
      .select("id");
    if (error) {
      throw failure("mengubah tamu", error.message, error);
    }
    return data.length;
  }

  async setRsvp(
    invitationId: string,
    guestId: string,
    rsvp: GuestRsvp | null,
  ): Promise<boolean> {
    const { data, error } = await this.supabase
      .from("guests")
      .update(
        rsvp
          ? {
              rsvp_status: rsvp.status,
              rsvp_pax: rsvp.pax,
              rsvp_events: [...rsvp.events],
              rsvp_at: new Date().toISOString(),
            }
          : {
              rsvp_status: null,
              rsvp_pax: null,
              rsvp_events: [],
              rsvp_at: null,
            },
      )
      .eq("id", guestId)
      .eq("invitation_id", invitationId)
      .select("id");
    if (error) {
      throw failure("menyimpan RSVP tamu", error.message, error);
    }
    return data.length > 0;
  }

  async setEvents(
    invitationId: string,
    guestId: string,
    eventTitles: readonly string[] | null,
  ): Promise<boolean> {
    const { data, error } = await this.supabase
      .from("guests")
      .update({ event_titles: eventTitles ? [...eventTitles] : null })
      .eq("id", guestId)
      .eq("invitation_id", invitationId)
      .select("id");
    if (error) {
      throw failure("menyimpan sesi acara tamu", error.message, error);
    }
    return data.length > 0;
  }

  async delete(invitationId: string, guestId: string): Promise<boolean> {
    return (await this.deleteMany(invitationId, [guestId])) > 0;
  }

  async markInvitationsSent(
    invitationId: string,
    guestIds: readonly string[],
  ): Promise<number> {
    const { data, error } = await this.supabase
      .from("guests")
      .update({
        invitation_sent_at: new Date().toISOString(),
      })
      .eq("invitation_id", invitationId)
      .in("id", [...guestIds])
      .select("id");
    if (error) {
      throw failure("menandai undangan terkirim", error.message, error);
    }
    return data.length;
  }

  async deleteMany(
    invitationId: string,
    guestIds: readonly string[],
  ): Promise<number> {
    const { data, error } = await this.supabase
      .from("guests")
      .delete()
      .eq("invitation_id", invitationId)
      .in("id", [...guestIds])
      .select("id");
    if (error) {
      throw failure("menghapus tamu", error.message, error);
    }
    return data.length;
  }

  async createGroup(
    invitationId: string,
    fields: GroupFields,
  ): Promise<"saved" | "duplicate"> {
    const { error } = await this.supabase
      .from("guest_groups")
      .insert({ ...toGroupRow(fields), invitation_id: invitationId });
    if (error?.code === UNIQUE_VIOLATION) return "duplicate";
    if (error) {
      throw failure("menyimpan grup tamu", error.message, error);
    }
    return "saved";
  }

  async updateGroup(
    invitationId: string,
    groupId: string,
    fields: GroupFields,
  ): Promise<"saved" | "duplicate" | "not_found"> {
    const { data, error } = await this.supabase
      .from("guest_groups")
      .update(toGroupRow(fields))
      .eq("id", groupId)
      .eq("invitation_id", invitationId)
      .select("id");
    if (error?.code === UNIQUE_VIOLATION) return "duplicate";
    if (error) {
      throw failure("mengubah grup tamu", error.message, error);
    }
    return data.length > 0 ? "saved" : "not_found";
  }

  async deleteGroup(invitationId: string, groupId: string): Promise<boolean> {
    const { data, error } = await this.supabase
      .from("guest_groups")
      .delete()
      .eq("id", groupId)
      .eq("invitation_id", invitationId)
      .select("id");
    if (error) {
      throw failure("menghapus grup tamu", error.message, error);
    }
    return data.length > 0;
  }
}

export class SupabaseManagedInvitationRepository
  implements ManagedInvitationRepository
{
  constructor(private readonly supabase: AppSupabaseClient) {}

  async findById(id: string): Promise<ManagedInvitation | null> {
    const { data, error } = await this.supabase
      .from("invitations")
      .select(
        "id, slug, link_mode, owner_id, published_at, share_message, order:orders!invitations_order_owner_fkey (package:packages!orders_package_id_fkey (feature_keys))",
      )
      .eq("id", id)
      .maybeSingle();
    if (error) {
      throw failure(`memuat undangan ${id}`, error.message, error);
    }
    return data
      ? {
          id: data.id,
          slug: data.slug,
          linkMode: data.link_mode,
          ownerId: data.owner_id,
          publishedAt: data.published_at,
          shareMessage: data.share_message,
          featureKeys: data.order?.package?.feature_keys ?? [],
        }
      : null;
  }

  async updateShareMessage(id: string, message: string): Promise<void> {
    const { error } = await this.supabase
      .from("invitations")
      .update({ share_message: message })
      .eq("id", id);
    if (error) {
      throw failure("menyimpan pesan undangan", error.message, error);
    }
  }
}
