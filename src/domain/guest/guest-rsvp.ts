/**
 * RSVP values and limits without the input schemas, so the guest page's client components
 * can use them without shipping Zod to every guest's phone (see guest-response.ts).
 */
export const RSVP_STATUSES = ["attending", "not_attending"] as const;
export type RsvpStatus = (typeof RSVP_STATUSES)[number];

export const MAX_RSVP_PAX = 10;
/** Events one guest can pick in "RSVP per acara". */
export const MAX_RSVP_EVENTS = 10;
export const MAX_RSVP_EVENT_TITLE = 120;
export const MAX_WISH_LENGTH = 500;

export interface GuestRsvp {
  readonly status: RsvpStatus;
  /** Present only when attending. */
  readonly pax: number | null;
  /** Titles of the events the guest comes to; empty when not asked or not attending. */
  readonly events: readonly string[];
}

export interface GuestWish {
  readonly guestName: string;
  readonly message: string;
  readonly createdAt: string;
}
