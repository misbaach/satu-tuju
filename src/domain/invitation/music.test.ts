import { describe, expect, it } from "vitest";
import { checkMusicFile, isMusicPathFor, MAX_MUSIC_BYTES } from "./music";

const ID = "d0000000-0000-0000-0000-000000000002";

describe("checkMusicFile", () => {
  it("accepts common audio formats within the size limit", () => {
    expect(checkMusicFile({ contentType: "audio/mpeg", size: 4_000_000 })).toBe(
      null,
    );
  });

  it("rejects other file types and oversized files", () => {
    expect(checkMusicFile({ contentType: "video/mp4", size: 10 })).toBe("type");
    expect(
      checkMusicFile({ contentType: "audio/mpeg", size: MAX_MUSIC_BYTES + 1 }),
    ).toBe("size");
  });
});

describe("isMusicPathFor", () => {
  it("only accepts files in this invitation's folder", () => {
    expect(isMusicPathFor(ID, `invitation-audio/${ID}/lagu.mp3`)).toBe(true);
    expect(isMusicPathFor(ID, "invitation-audio/lain/lagu.mp3")).toBe(false);
    expect(isMusicPathFor(ID, `invitation-audio/${ID}/../x.mp3`)).toBe(false);
  });
});
