import { normalizePhoneNumber } from "./phone-number";

/**
 * "Tulis nama tamu" (Basic, filled in by the customer): one name per line, with an
 * optional sapaan in front and an optional WhatsApp number after a comma
 * ("Bapak Andi, 0812..."). Each name becomes one guest and one link /u/<slug>?to=<name>.
 */

/** Sapaan the customer can put in front of every name in one go. */
export const GUEST_SALUTATIONS = [
  "",
  "Bapak",
  "Ibu",
  "Bapak/Ibu",
  "Saudara",
  "Saudari",
  "Sdr/i",
] as const;
export type GuestSalutation = (typeof GUEST_SALUTATIONS)[number];

export function isGuestSalutation(value: string): value is GuestSalutation {
  return (GUEST_SALUTATIONS as readonly string[]).includes(value);
}

/** Names per "Tambahkan": enough for one family group, small enough for one request. */
export const MAX_NAMES_PER_ADD = 200;

/** Same limit as the name read back from the link (parseLinkGuestName). */
export const MAX_GUEST_NAME_LENGTH = 60;

export interface ParsedGuestName {
  readonly name: string;
  /** WhatsApp digits (62...), or null when the line had no number. */
  readonly phoneNumber: string | null;
}

export interface ParsedGuestNames {
  /** Ready to save, without duplicates (ignoring case). */
  readonly names: readonly string[];
  /** The same guests with the number written after their name, if any. */
  readonly guests: readonly ParsedGuestName[];
  /** Names whose number could not be read; they are saved without one. */
  readonly invalidPhones: readonly string[];
  /** Lines longer than MAX_GUEST_NAME_LENGTH, left out. */
  readonly tooLong: readonly string[];
  /** More than MAX_NAMES_PER_ADD lines; the rest was left out. */
  readonly truncated: boolean;
}

/** "1. Andi", "- Andi", "• Andi" → "Andi": lists pasted from notes or WhatsApp. */
const LIST_MARKER = /^(?:\d{1,3}[.)]|[-*•])\s+/;

function withSalutation(name: string, salutation: GuestSalutation): string {
  if (!salutation) return name;
  const lower = name.toLowerCase();
  const prefix = salutation.toLowerCase();
  // "Bapak Andi" with sapaan "Bapak" stays "Bapak Andi".
  if (lower === prefix || lower.startsWith(`${prefix} `)) return name;
  return `${salutation} ${name}`;
}

/** Text after the last comma that is written like a phone number. */
const PHONE_LIKE = /^[+\d][\d\s.\-()]{5,}$/;

/** "Bapak Andi, 0812-3456-7890" -> name and number; "Andy & Zhea" -> name only. */
function splitPhone(line: string): {
  readonly name: string;
  readonly phone: string | null;
  readonly invalid: boolean;
} {
  const comma = line.lastIndexOf(",");
  if (comma < 0) return { name: line, phone: null, invalid: false };
  const tail = line.slice(comma + 1).trim();
  if (!PHONE_LIKE.test(tail))
    return { name: line, phone: null, invalid: false };
  const name = line.slice(0, comma).trim();
  const phone = normalizePhoneNumber(tail);
  return { name, phone, invalid: phone === null };
}

export function parseGuestNames(
  text: string,
  salutation: GuestSalutation = "",
): ParsedGuestNames {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.replace(/\s+/g, " ").trim().replace(LIST_MARKER, ""))
    .filter(Boolean);
  const truncated = lines.length > MAX_NAMES_PER_ADD;
  const seen = new Set<string>();
  const guests: ParsedGuestName[] = [];
  const tooLong: string[] = [];
  const invalidPhones: string[] = [];
  for (const line of lines.slice(0, MAX_NAMES_PER_ADD)) {
    const split = splitPhone(line);
    if (!split.name) continue;
    const name = withSalutation(split.name, salutation);
    if (name.length > MAX_GUEST_NAME_LENGTH) {
      tooLong.push(split.name);
      continue;
    }
    const key = name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    if (split.invalid) invalidPhones.push(name);
    guests.push({ name, phoneNumber: split.phone });
  }
  return {
    names: guests.map((guest) => guest.name),
    guests,
    invalidPhones,
    tooLong,
    truncated,
  };
}
