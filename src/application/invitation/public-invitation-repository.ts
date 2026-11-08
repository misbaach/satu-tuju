import type { GuestRsvp, GuestWish } from "@/domain/guest/guest-response";
import type { LinkMode } from "@/domain/invitation/invitation-link";

export interface PublishedInvitationRecord {
  readonly id: string;
  readonly slug: string;
  readonly linkMode: LinkMode;
  readonly countdownEnabled: boolean;
  /** Raw stored layout; parsed and validated by the domain. */
  readonly publishedLayout: unknown;
  /** Background music ("<bucket>/<object>"), set by an admin. */
  readonly musicPath: string | null;
  /** "Masa aktif": after this the page says the invitation has ended. Null: no end. */
  readonly activeUntil: string | null;
}

export interface InvitationGuestRecord {
  readonly name: string;
  readonly rsvp: GuestRsvp | null;
  /** "Sesi acara" for this guest (or their group); null: every event. */
  readonly eventTitles: readonly string[] | null;
}

/** "pending": kept back until the couple shows it ("Tinjau"). */
export type WishSubmission =
  | "saved"
  | "pending"
  | "unknown_guest"
  | "limit_reached";

/** Shared link: "not_found" when it is not a published, active shared link. */
export type SharedRsvpSubmission = "saved" | "not_found" | "limit_reached";

/** Access used by the public invitation page (anonymous visitors). */
export interface PublicInvitationRepository {
  findPublishedBySlug(slug: string): Promise<PublishedInvitationRecord | null>;
  /** The guest behind a personal link; null for unknown tokens. */
  findGuest(
    slug: string,
    accessToken: string,
  ): Promise<InvitationGuestRecord | null>;
  recordGuestOpen(accessToken: string): Promise<void>;
  listWishes(invitationId: string): Promise<readonly GuestWish[]>;
  /** False when the token does not belong to a published personal link. */
  submitRsvp(accessToken: string, rsvp: GuestRsvp): Promise<boolean>;
  submitWish(accessToken: string, message: string): Promise<WishSubmission>;
  /** Shared link (Basic): the answer is recorded under the name the guest typed. */
  submitSharedRsvp(
    slug: string,
    name: string,
    rsvp: GuestRsvp,
  ): Promise<SharedRsvpSubmission>;
  submitSharedWish(
    slug: string,
    name: string,
    message: string,
  ): Promise<WishSubmission>;
}
