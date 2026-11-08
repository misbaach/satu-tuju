import { describe, expect, it } from "vitest";
import { DEFAULT_THEME } from "./theme";
import { parseThemeLook } from "./theme-look";

const cover = { type: "cover", props: { id: "c1", title: "Andi & Ani" } };
const countdown = {
  type: "countdown",
  props: { id: "cd1", target: "2026-12-12T09:00:00+07:00" },
};

describe("parseThemeLook", () => {
  it("reads the theme and the cover title, wherever the cover is", () => {
    const look = parseThemeLook({ content: [countdown, cover] }, "Fallback");

    expect(look.theme).toEqual(DEFAULT_THEME);
    expect(look.coverTitle).toBe("Andi & Ani");
    expect(look.blocks).toHaveLength(2);
  });

  it("falls back to the theme's name without a cover", () => {
    expect(parseThemeLook({ content: [countdown] }, "Klasik").coverTitle).toBe(
      "Klasik",
    );
  });
});
