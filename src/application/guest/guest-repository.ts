import type { GroupRsvpSettings } from "@/domain/guest/group-rsvp";
import type { GuestRsvp } from "@/domain/guest/guest-response";
import type { GuestCategory } from "@/domain/guest/guest-rules";
import type { LinkMode } from "@/domain/invitation/invitation-link";

export interface GuestView {
  readonly id: string;
  readonly name: string;
  readonly phoneNumber: string | null;
  readonly groupName: string | null;
  readonly email: string | null;
  readonly description: string | null;
  readonly category: GuestCategory;
  /** "No. urut" from the customer's spreadsheet. */
  readonly sortCode: string | null;
  /** "Sesi acara" chosen for this guest; null follows the group (or every event). */
  readonly eventTitles: readonly string[] | null;
  /** When the team sent the invitation (by hand for now); null: not yet. */
  readonly invitationSentAt: string | null;
  readonly openCount: number;
  readonly lastOpenedAt: string | null;
  /** Secret of the personal link; only the owner and admins can read it. */
  readonly accessToken: string;
  readonly rsvp: GuestRsvp | null;
  readonly createdAt: string;
}

/** Where a guest stands: not sent yet, sent, link opened, or answered. */
export const GUEST_STATUSES = [
  "new",
  "sent",
  "opened",
  "attending",
  "not_attending",
] as const;
export type GuestStatus = (typeof GUEST_STATUSES)[number];

export function isGuestStatus(value: string): value is GuestStatus {
  return (GUEST_STATUSES as readonly string[]).includes(value);
}

export function guestStatusOf(guest: GuestView): GuestStatus {
  if (guest.rsvp) return guest.rsvp.status;
  if (guest.openCount > 0) return "opened";
  return guest.invitationSentAt ? "sent" : "new";
}

export interface GuestFields {
  readonly name: string;
  readonly phoneNumber: string | null;
  readonly groupName: string | null;
  readonly email: string | null;
  readonly description: string | null;
  readonly category: GuestCategory;
  readonly sortCode: string | null;
}

/** "Edit Informasi Tamu" for the ticked guests: only the parts switched on change. */
export interface GuestPatch {
  readonly groupName?: string | null;
  readonly category?: GuestCategory;
}

export interface GuestSearch {
  /** Safe to embed in a filter: wildcard and separator characters are removed. */
  readonly text: string;
  /** Digits for matching phone numbers, already in 62... form. */
  readonly phoneDigits: string | null;
}

/** Whether the customer has sent the guest their invitation ("Belum" / "Terkirim"). */
export type GuestDelivery = "unsent" | "sent";

export interface GuestListQuery {
  readonly search: GuestSearch | null;
  readonly groupName: string | null;
  readonly status?: GuestStatus | undefined;
  readonly delivery?: GuestDelivery | undefined;
  readonly category?: GuestCategory | undefined;
  /** Only these guests, e.g. the rows ticked before "Kirim WhatsApp". */
  readonly ids?: readonly string[] | undefined;
  readonly page: number;
  readonly pageSize: number;
}

export interface GuestPage {
  readonly guests: readonly GuestView[];
  readonly total: number;
}

export interface GuestGroup {
  readonly id: string;
  readonly name: string;
  readonly description: string | null;
  /** Events this group's guests see; null: every event. */
  readonly eventTitles: readonly string[] | null;
  /** "Acara Utama": shown in the countdown; null keeps the invitation default. */
  readonly primaryEventTitle: string | null;
  readonly rsvp: GroupRsvpSettings;
  readonly guestCount: number;
  readonly attending: number;
  readonly notAttending: number;
}

export interface GroupFields {
  readonly name: string;
  readonly description: string | null;
  readonly eventTitles: readonly string[] | null;
  readonly primaryEventTitle: string | null;
  readonly rsvp: GroupRsvpSettings;
}

/** All operations are scoped to one invitation; RLS adds the ownership check. */
export interface GuestRepository {
  list(invitationId: string, query: GuestListQuery): Promise<GuestPage>;
  /** Every guest, for "Ekspor"; capped well above any wedding. */
  listAll(invitationId: string): Promise<readonly GuestView[]>;
  /** How many guests have had their invitation sent at least once. */
  countSent(invitationId: string): Promise<number>;
  /** Every guest of the invitation. */
  countAll(invitationId: string): Promise<number>;
  /** Guests per status, as the status filter splits them (one bucket each). */
  countByStatus(
    invitationId: string,
  ): Promise<Readonly<Record<GuestStatus, number>>>;
  listGroups(invitationId: string): Promise<readonly GuestGroup[]>;
  /** Phone number -> guest id, for duplicate detection. */
  listPhoneNumbers(invitationId: string): Promise<ReadonlyMap<string, string>>;
  /** Every guest name on the invitation, lower-cased, to skip names added twice. */
  listNames(invitationId: string): Promise<ReadonlySet<string>>;
  insertMany(
    invitationId: string,
    guests: readonly GuestFields[],
  ): Promise<void>;
  update(
    invitationId: string,
    guestId: string,
    fields: GuestFields,
  ): Promise<boolean>;
  /** Returns how many guests changed. */
  updateMany(
    invitationId: string,
    guestIds: readonly string[],
    patch: GuestPatch,
  ): Promise<number>;
  /** RSVP recorded by the team; null clears the answer. */
  setRsvp(
    invitationId: string,
    guestId: string,
    rsvp: GuestRsvp | null,
  ): Promise<boolean>;
  setEvents(
    invitationId: string,
    guestId: string,
    eventTitles: readonly string[] | null,
  ): Promise<boolean>;
  delete(invitationId: string, guestId: string): Promise<boolean>;
  /** "Kirim WhatsApp" was used for these guests; returns how many. */
  markInvitationsSent(
    invitationId: string,
    guestIds: readonly string[],
  ): Promise<number>;
  /** Returns how many guests were deleted. */
  deleteMany(
    invitationId: string,
    guestIds: readonly string[],
  ): Promise<number>;
  /** "duplicate": another group of this invitation has the name. */
  createGroup(
    invitationId: string,
    fields: GroupFields,
  ): Promise<"saved" | "duplicate">;
  updateGroup(
    invitationId: string,
    groupId: string,
    fields: GroupFields,
  ): Promise<"saved" | "duplicate" | "not_found">;
  /** The group's guests stay, without a group. */
  deleteGroup(invitationId: string, groupId: string): Promise<boolean>;
}

export interface ManagedInvitation {
  readonly id: string;
  readonly slug: string;
  readonly linkMode: LinkMode;
  readonly ownerId: string;
  readonly publishedAt: string | null;
  /** "Bagikan" message template; null until the customer saves one. */
  readonly shareMessage: string | null;
  /** The package's feature keys (price list); see packageScope(). */
  readonly featureKeys: readonly string[];
}

export interface ManagedInvitationRepository {
  /** Null when the invitation does not exist or the user may not see it (RLS). */
  findById(id: string): Promise<ManagedInvitation | null>;
  updateShareMessage(id: string, message: string): Promise<void>;
}
