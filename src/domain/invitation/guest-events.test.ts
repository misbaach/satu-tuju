import { describe, expect, it } from "vitest";
import { blocksForGuest } from "./guest-events";
import type { Block } from "./layout";

// Only the parts blocksForGuest reads.
const blocks = [
  { type: "cover", props: { id: "c", title: "Andi & Ani" } },
  { type: "event", props: { id: "e1", title: "Akad" } },
  { type: "event", props: { id: "e2", title: "Resepsi" } },
] as unknown as readonly Block[];

describe("blocksForGuest", () => {
  it("keeps every event when the guest has no sesi acara", () => {
    expect(blocksForGuest(blocks, null)).toBe(blocks);
  });

  it("drops the events the guest is not invited to, and nothing else", () => {
    expect(
      blocksForGuest(blocks, ["Resepsi"]).map((block) => block.props.id),
    ).toEqual(["c", "e2"]);
  });
});
