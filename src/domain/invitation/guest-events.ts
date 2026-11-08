import type { Block } from "./layout";

/**
 * "Sesi acara": a guest invited to some events only sees those event cards (and can only
 * RSVP for those). Null means every event; other sections are never touched.
 */
export function blocksForGuest(
  blocks: readonly Block[],
  eventTitles: readonly string[] | null,
): readonly Block[] {
  if (!eventTitles) return blocks;
  const invited = new Set(eventTitles);
  return blocks.filter(
    (block) => block.type !== "event" || invited.has(block.props.title),
  );
}
