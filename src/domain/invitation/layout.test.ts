import { describe, expect, it } from "vitest";
import { isBlockEnabled, parseLayout } from "./layout";
import { DEFAULT_THEME } from "./theme";

const cover = { type: "cover", props: { id: "c1", title: "Andi & Ani" } };
const countdown = {
  type: "countdown",
  props: { id: "cd1", target: "2026-12-12T09:00:00+07:00" },
};

describe("parseLayout", () => {
  it("applies block and theme defaults", () => {
    const layout = parseLayout({ content: [cover] });

    expect(layout.theme).toEqual(DEFAULT_THEME);
    expect(layout.blocks).toEqual([
      {
        type: "cover",
        props: {
          id: "c1",
          title: "Andi & Ani",
          eyebrow: "The Wedding of",
          dateText: "",
          guestGreeting: "Kepada Yth. Bapak/Ibu/Saudara/i",
          bottomText: "",
        },
      },
    ]);
    expect(layout.issues).toEqual([]);
  });

  it("keeps custom palette colours and fills in the rest", () => {
    const layout = parseLayout({
      root: { props: { palette: { primary: "#123456" } } },
      content: [],
    });

    expect(layout.theme.palette.primary).toBe("#123456");
    expect(layout.theme.palette.background).toBe(
      DEFAULT_THEME.palette.background,
    );
  });

  it("skips unknown components instead of breaking the page", () => {
    const layout = parseLayout({
      content: [{ type: "hologram", props: { id: "x" } }, cover],
    });

    expect(layout.blocks.map((block) => block.type)).toEqual(["cover"]);
    expect(layout.issues).toEqual([
      { kind: "unknown_type", index: 0, type: "hologram" },
    ]);
  });

  it("skips components whose props fail validation", () => {
    const layout = parseLayout({
      content: [
        { type: "cover", props: { id: "c1", title: "" } },
        {
          type: "event",
          props: {
            id: "e1",
            title: "Akad",
            date: "12-12-2026",
            startTime: "09:00",
            venue: "Masjid",
          },
        },
      ],
    });

    expect(layout.blocks).toEqual([]);
    expect(layout.issues).toEqual([
      { kind: "invalid_props", index: 0, type: "cover" },
      { kind: "invalid_props", index: 1, type: "event" },
    ]);
  });

  it("rejects images outside the public buckets", () => {
    const layout = parseLayout({
      content: [
        {
          type: "gallery",
          props: {
            id: "g1",
            photos: [
              {
                photo: {
                  path: "private/../secret.webp",
                  width: 10,
                  height: 10,
                },
              },
            ],
          },
        },
      ],
    });

    expect(layout.issues).toEqual([
      { kind: "invalid_props", index: 0, type: "gallery" },
    ]);
  });

  it("falls back to the default theme when the theme is invalid", () => {
    const layout = parseLayout({
      root: { props: { palette: { primary: "red" } } },
      content: [cover],
    });

    expect(layout.theme).toEqual(DEFAULT_THEME);
    expect(layout.blocks).toHaveLength(1);
    expect(layout.issues).toEqual([{ kind: "invalid_theme" }]);
  });

  it.each([
    null,
    "not a layout",
    { content: "nope" },
  ])("returns an empty layout for malformed data (%s)", (raw) => {
    expect(parseLayout(raw)).toEqual({
      theme: DEFAULT_THEME,
      blocks: [],
      issues: [{ kind: "invalid_layout" }],
    });
  });
});

describe("isBlockEnabled", () => {
  const [countdownBlock] = parseLayout({ content: [countdown] }).blocks;
  const [coverBlock] = parseLayout({ content: [cover] }).blocks;

  it("hides the countdown when the package does not include it", () => {
    expect(countdownBlock).toBeDefined();
    expect(coverBlock).toBeDefined();
    if (!countdownBlock || !coverBlock) return;

    expect(isBlockEnabled(countdownBlock, { countdown: false })).toBe(false);
    expect(isBlockEnabled(countdownBlock, { countdown: true })).toBe(true);
    expect(isBlockEnabled(coverBlock, { countdown: false })).toBe(true);
  });
});
