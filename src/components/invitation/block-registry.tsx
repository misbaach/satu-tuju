import type { ReactNode } from "react";
import type { BlockProps, BlockType } from "@/domain/invitation/block-schemas";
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
import type { RenderContext } from "./render-context";

type BlockRenderer<Type extends BlockType> = (input: {
  readonly props: BlockProps<Type>;
  readonly context: RenderContext;
}) => ReactNode;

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
  const render = BLOCK_RENDERERS[block.type] as BlockRenderer<
    typeof block.type
  >;
  // data-block lets a theme decorate sections by type (see decor.css), here and in the editor.
  return (
    <div data-block={block.type} className="relative">
      {render({ props: block.props, context })}
    </div>
  );
}
