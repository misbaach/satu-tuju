/** Field limits shared by the single-guest form, bulk import and their previews. */
export const MAX_GUEST_NAME_LENGTH = 120;
export const MAX_GROUP_NAME_LENGTH = 60;
export const MAX_GROUP_DESCRIPTION_LENGTH = 300;
export const MAX_GUEST_EMAIL_LENGTH = 254;
export const MAX_GUEST_DESCRIPTION_LENGTH = 500;
/** "No. urut" from the customer's spreadsheet, e.g. "B1". */
export const MAX_SORT_CODE_LENGTH = 20;
/** Per import request; larger lists are split by the customer. */
export const MAX_IMPORT_ROWS = 1000;

/** "Kategori": how the couple ranks the guest. */
export const GUEST_CATEGORIES = ["regular", "vip", "vvip"] as const;
export type GuestCategory = (typeof GUEST_CATEGORIES)[number];

export const GUEST_CATEGORY_LABELS: Readonly<Record<GuestCategory, string>> = {
  regular: "Regular",
  vip: "VIP",
  vvip: "VVIP",
};

export function isGuestCategory(value: string): value is GuestCategory {
  return (GUEST_CATEGORIES as readonly string[]).includes(value);
}

/** "VVIP", "vip", "Reguler"…; anything else counts as regular. */
export function guestCategoryFrom(raw: string): GuestCategory {
  const value = raw.trim().toLowerCase().replace(/\s+/g, "");
  return isGuestCategory(value) ? value : "regular";
}

const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

/** Loose check, the same as the database's: something@domain.tld. */
export function isEmailAddress(value: string): boolean {
  return value.length <= MAX_GUEST_EMAIL_LENGTH && EMAIL_PATTERN.test(value);
}

/** Collapses inner whitespace so "Keluarga  Pria" and "Keluarga Pria" are one group. */
export function normalizeGroupName(raw: string): string | null {
  const name = raw.trim().replace(/\s+/g, " ");
  return name === "" ? null : name;
}
