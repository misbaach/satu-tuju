import { z } from "zod";
import {
  DEFAULT_GROUP_RSVP,
  MAX_GROUP_RSVP_QUESTION,
  MAX_GROUP_RSVP_QUOTA,
  MAX_GROUP_RSVP_TEMPLATE_KEY,
} from "@/domain/guest/group-rsvp";
import {
  MAX_RSVP_EVENT_TITLE,
  MAX_RSVP_EVENTS,
  MAX_RSVP_PAX,
} from "@/domain/guest/guest-rsvp";
import {
  GUEST_CATEGORIES,
  isEmailAddress,
  MAX_GROUP_DESCRIPTION_LENGTH,
  MAX_GROUP_NAME_LENGTH,
  MAX_GUEST_DESCRIPTION_LENGTH,
  MAX_GUEST_NAME_LENGTH,
  MAX_SORT_CODE_LENGTH,
  normalizeGroupName,
} from "@/domain/guest/guest-rules";
import { normalizePhoneNumber } from "@/domain/guest/phone-number";
import type { GuestSearch } from "./guest-repository";

export const INVALID_PHONE_MESSAGE =
  "Nomor HP tidak valid. Contoh: 0812-3456-7890.";

/** Empty text is stored as null. */
function optionalText(max: number, message: string) {
  return z
    .string()
    .trim()
    .max(max, message)
    .transform((text) => (text === "" ? null : text.replace(/[ \t]+/g, " ")))
    .prefault("");
}

const groupNameSchema = z
  .string()
  .max(
    MAX_GROUP_NAME_LENGTH,
    `Grup maksimal ${MAX_GROUP_NAME_LENGTH} karakter.`,
  )
  .transform(normalizeGroupName);

/** Add / edit one guest ("Tambah Tamu", "Detail Tamu" → Informasi). Only the name is required. */
export const guestInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Nama tamu wajib diisi.")
    .max(
      MAX_GUEST_NAME_LENGTH,
      `Nama maksimal ${MAX_GUEST_NAME_LENGTH} karakter.`,
    )
    .transform((name) => name.replace(/\s+/g, " ")),
  phoneNumber: z
    .string()
    .trim()
    .refine(
      (phone) => phone === "" || normalizePhoneNumber(phone) !== null,
      INVALID_PHONE_MESSAGE,
    )
    .transform((phone) => (phone === "" ? null : normalizePhoneNumber(phone))),
  groupName: groupNameSchema,
  email: z
    .string()
    .trim()
    .toLowerCase()
    .refine(
      (email) => email === "" || isEmailAddress(email),
      "Email tidak valid. Contoh: nama@gmail.com.",
    )
    .transform((email) => (email === "" ? null : email))
    .prefault(""),
  description: optionalText(
    MAX_GUEST_DESCRIPTION_LENGTH,
    `Deskripsi maksimal ${MAX_GUEST_DESCRIPTION_LENGTH} karakter.`,
  ),
  category: z.enum(GUEST_CATEGORIES).default("regular"),
  sortCode: optionalText(
    MAX_SORT_CODE_LENGTH,
    `No. urut maksimal ${MAX_SORT_CODE_LENGTH} karakter.`,
  ),
});

export type GuestInputField = keyof z.output<typeof guestInputSchema>;

const guestIdsSchema = z
  .array(z.uuid())
  .min(1, "Pilih tamu terlebih dahulu.")
  .max(1000)
  .transform((ids) => [...new Set(ids)]);

/** "Edit Informasi Tamu" for the ticked guests; at least one change switched on. */
export const guestBulkEditSchema = z
  .object({
    ids: guestIdsSchema,
    changeGroup: z.boolean(),
    groupName: groupNameSchema.prefault(""),
    changeCategory: z.boolean(),
    category: z.enum(GUEST_CATEGORIES).default("regular"),
  })
  .refine(
    (input) => input.changeGroup || input.changeCategory,
    "Nyalakan grup atau kategori yang ingin diubah.",
  );

export const guestIdsInputSchema = z.object({ ids: guestIdsSchema });

const eventTitlesSchema = z
  .array(z.string().trim().min(1).max(MAX_RSVP_EVENT_TITLE))
  .max(MAX_RSVP_EVENTS)
  .transform((titles) => [...new Set(titles)]);

/** "Detail Tamu" → RSVP: what the guest said by phone or in person. */
export const guestRsvpInputSchema = z
  .object({
    status: z.enum(["none", "attending", "not_attending"]),
    pax: z.coerce
      .number()
      .int()
      .min(1, "Minimal 1 orang.")
      .max(MAX_RSVP_PAX, `Maksimal ${MAX_RSVP_PAX} orang.`)
      .optional(),
    events: eventTitlesSchema.default([]),
  })
  .transform(({ status, pax, events }) =>
    status === "none"
      ? null
      : {
          status,
          pax: status === "attending" ? (pax ?? 1) : null,
          events: status === "attending" ? events : [],
        },
  );

/** "Sesi Acara": switched off, the guest follows the group (or sees every event). */
export const sessionInputSchema = z
  .object({ custom: z.boolean(), titles: eventTitlesSchema.default([]) })
  .transform(({ custom, titles }) => (custom ? titles : null));

const groupRsvpInputSchema = z
  .object({
    quota: z
      .number()
      .int()
      .min(0)
      .max(MAX_GROUP_RSVP_QUOTA)
      .nullable()
      .default(DEFAULT_GROUP_RSVP.quota),
    showContactForm: z.boolean().default(DEFAULT_GROUP_RSVP.showContactForm),
    question: z
      .string()
      .trim()
      .max(
        MAX_GROUP_RSVP_QUESTION,
        `Pertanyaan RSVP maksimal ${MAX_GROUP_RSVP_QUESTION} karakter.`,
      )
      .default(DEFAULT_GROUP_RSVP.question),
    paxQuestion: z
      .string()
      .trim()
      .max(
        MAX_GROUP_RSVP_QUESTION,
        `Pertanyaan jumlah tamu maksimal ${MAX_GROUP_RSVP_QUESTION} karakter.`,
      )
      .default(DEFAULT_GROUP_RSVP.paxQuestion),
    maxPax: z.number().int().min(1).max(10).default(DEFAULT_GROUP_RSVP.maxPax),
    templateKey: z
      .string()
      .trim()
      .max(MAX_GROUP_RSVP_TEMPLATE_KEY)
      .transform((key) => (key === "" ? null : key))
      .nullable()
      .default(DEFAULT_GROUP_RSVP.templateKey),
  })
  .prefault(DEFAULT_GROUP_RSVP);

/** "Tambah Grup" / "Ubah" a group. */
export const groupInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Nama grup wajib diisi.")
    .max(
      MAX_GROUP_NAME_LENGTH,
      `Nama grup maksimal ${MAX_GROUP_NAME_LENGTH} karakter.`,
    )
    .transform((name) => name.replace(/\s+/g, " ")),
  description: optionalText(
    MAX_GROUP_DESCRIPTION_LENGTH,
    `Deskripsi maksimal ${MAX_GROUP_DESCRIPTION_LENGTH} karakter.`,
  ),
  sessions: sessionInputSchema.prefault({ custom: false, titles: [] }),
  primaryEventTitle: optionalText(200, "Acara utama maksimal 200 karakter."),
  rsvp: groupRsvpInputSchema,
});

export type GroupInputField =
  | "name"
  | "description"
  | "primaryEventTitle"
  | "rsvp";

const MAX_SEARCH_LENGTH = 60;
const MIN_PHONE_SEARCH_DIGITS = 4;

/**
 * Builds a search that matches names (substring) and phone numbers. Characters that have a
 * meaning in database filters (wildcards, separators, quotes) are dropped, not escaped.
 */
export function toGuestSearch(raw: string | undefined): GuestSearch | null {
  const text = (raw ?? "")
    .replace(/[%_*,()"'\\]/g, " ")
    .trim()
    .replace(/\s+/g, " ")
    .slice(0, MAX_SEARCH_LENGTH);
  if (text === "") {
    return null;
  }
  const digits = text.replace(/\D/g, "");
  const phoneDigits =
    digits.length >= MIN_PHONE_SEARCH_DIGITS
      ? digits.replace(/^0/, "62")
      : null;
  return { text, phoneDigits };
}
