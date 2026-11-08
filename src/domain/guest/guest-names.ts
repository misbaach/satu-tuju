/**
 * "Tulis nama tamu" (Basic, filled in by the customer): one name per line, with an
 * optional sapaan in front. Each name becomes one guest and one link /u/<slug>?to=<name>.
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

export interface ParsedGuestNames {
  /** Ready to save, without duplicates (ignoring case). */
  readonly names: readonly string[];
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
  const names: string[] = [];
  const tooLong: string[] = [];
  for (const line of lines.slice(0, MAX_NAMES_PER_ADD)) {
    const name = withSalutation(line, salutation);
    if (name.length > MAX_GUEST_NAME_LENGTH) {
      tooLong.push(line);
      continue;
    }
    const key = name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    names.push(name);
  }
  return { names, tooLong, truncated };
}
