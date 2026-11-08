import { DomainError } from "@/domain/shared/domain-error";

/** Mirrors the `link_mode` enum in the database. */
export const LINK_MODES = ["public", "per_guest"] as const;
export type LinkMode = (typeof LINK_MODES)[number];

export const INVITATION_PATH_PREFIX = "/u";

// Matches private.generate_access_token(): 16 random bytes, base64url without padding.
const ACCESS_TOKEN_PATTERN = /^[A-Za-z0-9_-]{22}$/;

export class MissingGuestTokenError extends DomainError {
  constructor(slug: string) {
    super(
      "MISSING_GUEST_TOKEN",
      `Undangan "${slug}" memakai link per tamu, token tamu wajib ada.`,
    );
  }
}

export function isValidAccessToken(token: string): boolean {
  return ACCESS_TOKEN_PATTERN.test(token);
}

/** Basic invitations open from the shared link; per-guest ones only with the guest's token. */
export function opensWithoutGuestToken(linkMode: LinkMode): boolean {
  return linkMode === "public";
}

export function buildInvitationPath(
  slug: string,
  linkMode: LinkMode,
  guestToken?: string,
): string {
  const base = `${INVITATION_PATH_PREFIX}/${encodeURIComponent(slug)}`;
  if (opensWithoutGuestToken(linkMode)) {
    return base;
  }
  if (!guestToken) {
    throw new MissingGuestTokenError(slug);
  }
  return `${base}/${encodeURIComponent(guestToken)}`;
}

/** Query parameter carrying the guest name on shared (Basic) links: /u/<slug>?to=<nama>. */
export const GUEST_NAME_PARAM = "to";
const MAX_LINK_GUEST_NAME_LENGTH = 60;

/**
 * Guest name from a shared link. Anyone can edit it, so it is display-only: it never
 * identifies a guest (that is what personal links are for).
 */
export function parseLinkGuestName(
  raw: string | null | undefined,
): string | null {
  const name = (raw ?? "").trim().replace(/\s+/g, " ");
  return name ? name.slice(0, MAX_LINK_GUEST_NAME_LENGTH) : null;
}

/** The link one guest receives: the shared link with their name, or their personal link. */
export function buildGuestInvitationPath(
  slug: string,
  linkMode: LinkMode,
  guest: { readonly name: string; readonly accessToken: string },
): string {
  if (opensWithoutGuestToken(linkMode)) {
    const base = buildInvitationPath(slug, linkMode);
    return `${base}?${GUEST_NAME_PARAM}=${encodeURIComponent(guest.name)}`;
  }
  return buildInvitationPath(slug, linkMode, guest.accessToken);
}
