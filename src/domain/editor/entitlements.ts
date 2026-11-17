import { detectLayoutFeatures } from "@/domain/catalog/layout-features";
import type { BlockType } from "@/domain/invitation/block-schemas";
import type { Block } from "@/domain/invitation/layout";
import type { MotionLevel } from "@/domain/invitation/motion";

/** What the editor lets this user do for this invitation. */
export interface EditorEntitlements {
  /** Add, remove, reorder and duplicate components (drag & drop). */
  readonly canArrange: boolean;
  readonly photos: boolean;
  readonly countdown: boolean;
  readonly advancedMedia: boolean;
  /** "Love story" section (Medium, Pro; see package-scope.ts). */
  readonly loveStory: boolean;
  /** Gallery photos the package allows in total; null: no package limit. */
  readonly maxPhotos: number | null;
  /** "Full Motion": animated sections, cover and opening (Basic Full Motion). */
  readonly fullMotion: boolean;
  /** RSVP and wishes: by name on the shared link, by token on personal links. */
  readonly guestResponses: boolean;
  /** Admins see components that are hidden from customers. */
  readonly includeAdminOnlyComponents: boolean;
}

export interface PackageEntitlementSource {
  readonly includesFullEditor: boolean;
  readonly includesPhotos: boolean;
  readonly includesCountdown: boolean;
  readonly includesAdvancedMedia: boolean;
  /** From the package's feature keys ("love_story"). */
  readonly includesLoveStory: boolean;
  /** Basic: 10 gallery photos. Null: no package limit. */
  readonly maxPhotos: number | null;
  readonly includesFullMotion: boolean;
  /** "Add-on Kustomisasi Undangan" unlocks the full editor on Basic/Assisted. */
  readonly hasCustomizationAddon: boolean;
}

/** Admins compose custom invitations without package limits. */
export const ADMIN_ENTITLEMENTS: EditorEntitlements = {
  canArrange: true,
  photos: true,
  countdown: true,
  advancedMedia: true,
  loveStory: true,
  maxPhotos: null,
  fullMotion: true,
  guestResponses: true,
  includeAdminOnlyComponents: true,
};

export function customerEntitlements(
  pkg: PackageEntitlementSource,
): EditorEntitlements {
  return {
    canArrange: pkg.includesFullEditor || pkg.hasCustomizationAddon,
    photos: pkg.includesPhotos,
    countdown: pkg.includesCountdown,
    advancedMedia: pkg.includesAdvancedMedia,
    loveStory: pkg.includesLoveStory,
    maxPhotos: pkg.maxPhotos,
    fullMotion: pkg.includesFullMotion,
    guestResponses: true,
    includeAdminOnlyComponents: false,
  };
}

/** Components that may be inserted at all under these entitlements. */
export function isComponentAllowed(
  type: BlockType,
  entitlements: EditorEntitlements,
): boolean {
  if (type === "gallery") return entitlements.photos;
  if (type === "countdown") return entitlements.countdown;
  if (type === "video") return entitlements.advancedMedia;
  if (type === "story") return entitlements.loveStory;
  if (type === "rsvp" || type === "wishes") return entitlements.guestResponses;
  return true;
}

export type PublishViolation =
  | "photos"
  | "photoLimit"
  | "countdown"
  | "guestResponses"
  | "video"
  | "loveStory"
  | "motion";

/** Photos across the invitation's gallery sections. */
export function galleryPhotoCount(blocks: readonly Block[]): number {
  return blocks.reduce(
    (total, block) =>
      block.type === "gallery" ? total + block.props.photos.length : total,
    0,
  );
}

/**
 * Package features the layout uses but the package does not include. The editor already
 * hides them; this is the server-side check before anything reaches guests.
 */
export function findPublishViolations(
  blocks: readonly Block[],
  entitlements: EditorEntitlements,
  motion: MotionLevel = "standard",
): PublishViolation[] {
  const used = detectLayoutFeatures(blocks);
  const violations: PublishViolation[] = [];
  if (used.photos && !entitlements.photos) violations.push("photos");
  if (
    entitlements.maxPhotos !== null &&
    galleryPhotoCount(blocks) > entitlements.maxPhotos
  ) {
    violations.push("photoLimit");
  }
  if (used.countdown && !entitlements.countdown) violations.push("countdown");
  if (used.guestResponses && !entitlements.guestResponses) {
    violations.push("guestResponses");
  }
  if (used.video && !entitlements.advancedMedia) violations.push("video");
  if (
    !entitlements.loveStory &&
    blocks.some((block) => block.type === "story")
  ) {
    violations.push("loveStory");
  }
  if (motion === "full" && !entitlements.fullMotion) violations.push("motion");
  return violations;
}
