import type { LinkMode } from "@/domain/invitation/invitation-link";
import type { Block } from "@/domain/invitation/layout";

/** Package-gated features a layout uses; decides which package a theme needs. */
export interface LayoutFeatures {
  readonly photos: boolean;
  readonly countdown: boolean;
  /** RSVP or wishes: open to every package (shared link: guests type their name). */
  readonly guestResponses: boolean;
  /** YouTube videos ("Video & animasi"). */
  readonly video: boolean;
}

const GUEST_RESPONSE_BLOCKS: ReadonlySet<Block["type"]> = new Set([
  "rsvp",
  "wishes",
]);

function usesPhotos(block: Block): boolean {
  switch (block.type) {
    case "gallery":
      return true;
    case "cover":
      return block.props.backgroundImage !== undefined;
    case "couple":
      return block.props.partners.some((person) => person.photo !== undefined);
    case "story":
      return block.props.chapters.some(
        (chapter) => chapter.photo !== undefined,
      );
    default:
      return false;
  }
}

export function detectLayoutFeatures(blocks: readonly Block[]): LayoutFeatures {
  return {
    photos: blocks.some(usesPhotos),
    countdown: blocks.some((block) => block.type === "countdown"),
    guestResponses: blocks.some((block) =>
      GUEST_RESPONSE_BLOCKS.has(block.type),
    ),
    video: blocks.some((block) => block.type === "video"),
  };
}

export interface PackageFeatures {
  readonly code: string;
  readonly name: string;
  readonly sortOrder: number;
  readonly includesPhotos: boolean;
  readonly includesCountdown: boolean;
  readonly includesAdvancedMedia: boolean;
  readonly linkMode: LinkMode;
}

/** Whether the package includes every feature the layout uses. */
export function packageCovers(
  features: LayoutFeatures,
  pkg: PackageFeatures,
): boolean {
  return (
    (!features.photos || pkg.includesPhotos) &&
    (!features.countdown || pkg.includesCountdown) &&
    (!features.video || pkg.includesAdvancedMedia)
  );
}

/** The first package (by catalogue order) that includes every feature the layout uses. */
export function findMinimumPackage<Package extends PackageFeatures>(
  features: LayoutFeatures,
  packages: readonly Package[],
): Package | null {
  const covering = packages.filter((pkg) => packageCovers(features, pkg));
  return covering.toSorted((a, b) => a.sortOrder - b.sortOrder)[0] ?? null;
}
