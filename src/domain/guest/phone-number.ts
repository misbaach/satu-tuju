import { isValidPhoneNumber } from "@/domain/messaging/whatsapp-link";

const INDONESIA_CODE = "62";

/**
 * Turns the ways people write Indonesian numbers into WhatsApp/E.164 digits:
 * "0812-3456-7890", "+62 812 3456 7890", "62812...", "812..." -> "6281234567890".
 * Foreign numbers must be written with "+" and their country code.
 * Returns null when the input cannot be a phone number.
 */
export function normalizePhoneNumber(raw: string): string | null {
  const trimmed = raw.trim();
  const hasPlus = trimmed.startsWith("+");
  const digits = trimmed.replace(/[\s.\-()]/g, "").replace(/^\+/, "");
  if (!/^\d+$/.test(digits)) {
    return null;
  }

  let normalized: string;
  if (hasPlus || digits.startsWith(INDONESIA_CODE)) {
    normalized = digits;
  } else if (digits.startsWith("0")) {
    normalized = `${INDONESIA_CODE}${digits.slice(1)}`;
  } else if (digits.startsWith("8")) {
    normalized = `${INDONESIA_CODE}${digits}`;
  } else {
    return null;
  }
  return isValidPhoneNumber(normalized) ? normalized : null;
}
