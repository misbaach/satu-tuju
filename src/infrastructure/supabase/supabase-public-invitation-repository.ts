import type {
  InvitationGuestRecord,
  PublicInvitationRepository,
  PublishedInvitationRecord,
  SharedRsvpSubmission,
  WishSubmission,
} from "@/application/invitation/public-invitation-repository";
import type { GuestRsvp, GuestWish } from "@/domain/guest/guest-response";
import { failure } from "./failure";
import type { AppSupabaseClient } from "./server-client";

// Raised by submit_wish() when a guest has reached the limit (see the migration).
const LIMIT_REACHED_CODE = "P0001";

export class SupabasePublicInvitationRepository
  implements PublicInvitationRepository
{
  constructor(private readonly supabase: AppSupabaseClient) {}

  async findPublishedBySlug(
    slug: string,
  ): Promise<PublishedInvitationRecord | null> {
    const { data, error } = await this.supabase
      .rpc("get_published_invitation", { p_slug: slug })
      .maybeSingle();
    if (error) {
      throw failure(`memuat undangan "${slug}"`, error.message, error);
    }
    return data
      ? {
          id: data.id,
          slug: data.slug,
          linkMode: data.link_mode,
          countdownEnabled: data.countdown_enabled,
          publishedLayout: data.published_layout,
          musicPath: data.music_path ?? null,
          activeUntil: data.active_until ?? null,
        }
      : null;
  }

  async findGuest(
    slug: string,
    accessToken: string,
  ): Promise<InvitationGuestRecord | null> {
    const { data, error } = await this.supabase
      .rpc("get_invitation_guest", {
        p_slug: slug,
        p_access_token: accessToken,
      })
      .maybeSingle();
    if (error) {
      throw failure(`memuat tamu undangan "${slug}"`, error.message, error);
    }
    if (!data) {
      return null;
    }
    // The generated types mark every column non-null; rsvp_* are null until the guest answers.
    const status = data.rsvp_status ?? null;
    return {
      name: data.guest_name,
      rsvp: status
        ? {
            status,
            pax: data.rsvp_pax ?? null,
            events: data.rsvp_events ?? [],
          }
        : null,
      eventTitles: data.event_titles ?? null,
    };
  }

  async recordGuestOpen(accessToken: string): Promise<void> {
    const { error } = await this.supabase.rpc("record_guest_open", {
      p_access_token: accessToken,
    });
    if (error) {
      throw failure("mencatat link dibuka", error.message, error);
    }
  }

  async listWishes(invitationId: string): Promise<readonly GuestWish[]> {
    const { data, error } = await this.supabase.rpc("list_invitation_wishes", {
      p_invitation_id: invitationId,
    });
    if (error) {
      throw failure("memuat ucapan", error.message, error);
    }
    return data.map((row) => ({
      guestName: row.guest_name,
      message: row.message,
      createdAt: row.created_at,
    }));
  }

  async submitRsvp(accessToken: string, rsvp: GuestRsvp): Promise<boolean> {
    const { data, error } = await this.supabase.rpc("submit_rsvp", {
      p_access_token: accessToken,
      p_status: rsvp.status,
      // Ignored by the function when not attending.
      p_pax: rsvp.pax ?? 1,
      p_events: [...rsvp.events],
    });
    if (error) {
      throw failure("menyimpan konfirmasi kehadiran", error.message, error);
    }
    return data;
  }

  async submitWish(
    accessToken: string,
    message: string,
  ): Promise<WishSubmission> {
    const { data, error } = await this.supabase.rpc("submit_wish", {
      p_access_token: accessToken,
      p_message: message,
    });
    if (error?.code === LIMIT_REACHED_CODE) {
      return "limit_reached";
    }
    if (error) {
      throw failure("mengirim ucapan", error.message, error);
    }
    if (data === "pending") return "pending";
    return data ? "saved" : "unknown_guest";
  }

  async submitSharedRsvp(
    slug: string,
    name: string,
    rsvp: GuestRsvp,
  ): Promise<SharedRsvpSubmission> {
    const { data, error } = await this.supabase.rpc("submit_shared_rsvp", {
      p_slug: slug,
      p_name: name,
      p_status: rsvp.status,
      // Ignored by the function when not attending.
      p_pax: rsvp.pax ?? 1,
      p_events: [...rsvp.events],
    });
    if (error?.code === LIMIT_REACHED_CODE) {
      return "limit_reached";
    }
    if (error) {
      throw failure("menyimpan konfirmasi kehadiran", error.message, error);
    }
    return data ? "saved" : "not_found";
  }

  async submitSharedWish(
    slug: string,
    name: string,
    message: string,
  ): Promise<WishSubmission> {
    const { data, error } = await this.supabase.rpc("submit_shared_wish", {
      p_slug: slug,
      p_name: name,
      p_message: message,
    });
    if (error?.code === LIMIT_REACHED_CODE) {
      return "limit_reached";
    }
    if (error) {
      throw failure("mengirim ucapan", error.message, error);
    }
    if (data === "pending") return "pending";
    return data ? "saved" : "unknown_guest";
  }
}
