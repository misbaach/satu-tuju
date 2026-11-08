import { describe, expect, it } from "vitest";
import { FONT_CATALOG, FONT_KEYS, supportedWeight, themeSchema } from "./theme";

describe("themeSchema", () => {
  it("gives layouts saved before text styles regular, as-typed text", () => {
    const theme = themeSchema.parse({ fonts: { heading: "classic" } });
    expect(theme.textStyles).toEqual({
      heading: { weight: "regular", letterCase: "none", scale: 1 },
      accent: { weight: "regular", letterCase: "none", scale: 1 },
      body: { weight: "regular", letterCase: "none", scale: 1 },
    });
  });

  it("keeps a chosen weight and letter case per role", () => {
    const theme = themeSchema.parse({
      textStyles: { heading: { weight: "bold", letterCase: "uppercase" } },
    });
    expect(theme.textStyles.heading).toEqual({
      weight: "bold",
      letterCase: "uppercase",
      scale: 1,
    });
    expect(theme.textStyles.body.weight).toBe("regular");
  });

  it("rejects an unknown letter case", () => {
    expect(
      themeSchema.safeParse({
        textStyles: { body: { letterCase: "smallcaps" } },
      }).success,
    ).toBe(false);
  });
});

describe("supportedWeight", () => {
  it("keeps weights the font ships", () => {
    expect(supportedWeight("classic", "bold")).toBe("bold");
  });

  it("falls back to regular instead of a browser-faked bold", () => {
    expect(supportedWeight("script", "bold")).toBe("regular");
    expect(supportedWeight("classic", "medium")).toBe("regular");
  });
});

describe("FONT_CATALOG", () => {
  it("describes every font with regular available", () => {
    for (const key of FONT_KEYS) {
      expect(FONT_CATALOG[key].weights).toContain("regular");
    }
  });
});
