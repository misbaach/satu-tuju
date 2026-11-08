import { z } from "zod";
import {
  type GuestRsvp,
  MAX_RSVP_EVENT_TITLE,
  MAX_RSVP_EVENTS,
  MAX_RSVP_PAX,
  MAX_WISH_LENGTH,
  RSVP_STATUSES,
} from "./guest-rsvp";

export * from "./guest-rsvp";

/** RSVP form input; the head count is ignored when the guest cannot attend. */
export const rsvpInputSchema = z
  .object({
    status: z.enum(RSVP_STATUSES, "Pilih hadir atau tidak hadir."),
    pax: z.coerce
      .number()
      .int()
      .min(1, "Minimal 1 orang.")
      .max(MAX_RSVP_PAX, `Maksimal ${MAX_RSVP_PAX} orang.`)
      .optional(),
    events: z
      .array(z.string().trim().min(1).max(MAX_RSVP_EVENT_TITLE))
      .max(MAX_RSVP_EVENTS)
      .default([]),
  })
  .transform(
    ({ status, pax, events }): GuestRsvp => ({
      status,
      pax: status === "attending" ? (pax ?? 1) : null,
      events: status === "attending" ? [...new Set(events)] : [],
    }),
  );

/** Shared link: the name the guest types (prefilled from the link's "?to="). */
export const sharedGuestNameSchema = z
  .string()
  .trim()
  .min(1, "Tulis namamu terlebih dahulu.")
  .max(120, "Nama maksimal 120 karakter.")
  .transform((name) => name.replace(/\s+/g, " "));

export const wishInputSchema = z.object({
  message: z
    .string()
    .trim()
    .min(1, "Tulis ucapan terlebih dahulu.")
    .max(MAX_WISH_LENGTH, `Maksimal ${MAX_WISH_LENGTH} karakter.`),
});
