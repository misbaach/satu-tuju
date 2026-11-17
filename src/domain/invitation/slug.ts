/** Same rule as the `invitations.slug` check constraint. */
const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;
export const MIN_SLUG_LENGTH = 3;
export const MAX_SLUG_LENGTH = 64;

/** "Andi & Ani 2026" -> "andi-ani-2026": friendly input for the invitation link. */
export function toSlug(raw: string): string {
  return raw
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, MAX_SLUG_LENGTH)
    .replace(/-+$/, "");
}

export function isValidSlug(slug: string): boolean {
  return (
    slug.length >= MIN_SLUG_LENGTH &&
    slug.length <= MAX_SLUG_LENGTH &&
    SLUG_PATTERN.test(slug)
  );
}

/** What the system names a new invitation ("undangan-1a2b3c4d5e") before the names are known. */
const GENERATED_SLUG = /^undangan-[0-9a-f]{10}$/;

export function isGeneratedSlug(slug: string): boolean {
  return GENERATED_SLUG.test(slug);
}

/**
 * The link named after the couple ("opie-rena"), in the order the invitation shows them,
 * then "opie-rena-2", "opie-rena-3", ... for when the name is already taken.
 */
export function coupleSlugCandidates(
  first: string,
  second: string,
  count = 20,
): string[] {
  const base = toSlug(`${first} ${second}`).slice(0, MAX_SLUG_LENGTH - 3);
  if (!isValidSlug(base)) return [];
  return [
    base,
    ...Array.from({ length: count - 1 }, (_, index) => `${base}-${index + 2}`),
  ];
}
