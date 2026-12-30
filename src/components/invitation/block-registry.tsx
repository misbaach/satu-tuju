import type { ReactNode } from "react";
import type { BlockType } from "@/domain/invitation/block-schemas";
import type { Block } from "@/domain/invitation/layout";
import { CountdownBlock } from "./blocks/countdown-block";
import { CoupleBlock } from "./blocks/couple-block";
import { CoverBlock } from "./blocks/cover-block";
import { EventBlock } from "./blocks/event-block";
import { GalleryBlock } from "./blocks/gallery-block";
import { GiftBlock } from "./blocks/gift-block";
import { RsvpBlock } from "./blocks/rsvp-block";
import { StoryBlock } from "./blocks/story-block";
import { TextBlock } from "./blocks/text-block";
import { VideoBlock } from "./blocks/video-block";
import { WishesBlock } from "./blocks/wishes-block";
import type { BlockRenderer, RenderContext } from "./render-context";
import { SAFIR_RENDERERS } from "./safir/safir-blocks";

/**
 * One renderer per `library_items.code`. The mapped type makes a missing renderer a
 * compile error whenever a schema is added to BLOCK_SCHEMAS.
 */
export const BLOCK_RENDERERS: {
  readonly [Type in BlockType]: BlockRenderer<Type>;
} = {
  cover: CoverBlock,
  text: TextBlock,
  couple: CoupleBlock,
  event: EventBlock,
  countdown: CountdownBlock,
  gallery: GalleryBlock,
  video: VideoBlock,
  story: StoryBlock,
  gift: GiftBlock,
  rsvp: RsvpBlock,
  wishes: WishesBlock,
};

export function renderBlock(block: Block, context: RenderContext): ReactNode {
  // Safe: `block` is a discriminated union, so props always match the renderer for its type.
  // Safir draws its blocks with its own art-directed layouts; any it lacks fall back.
  const render = ((context.decor === "safir"
    ? SAFIR_RENDERERS[block.type]
    : undefined) ?? BLOCK_RENDERERS[block.type]) as BlockRenderer<
    typeof block.type
  >;
  // data-block lets a theme decorate sections by type (see decor.css), here and in the editor.
  return (
    <div data-block={block.type} className="relative">
      {render({ props: block.props, context })}
    </div>
  );
}
