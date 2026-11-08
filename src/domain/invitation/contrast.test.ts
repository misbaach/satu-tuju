import { describe, expect, it } from "vitest";
import { contrastRatio, relativeLuminance } from "./contrast";

describe("contrastRatio", () => {
  it("matches WCAG black on white", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 0);
  });

  it("is symmetric", () => {
    expect(contrastRatio("#fffaf5", "#181411")).toBeCloseTo(
      contrastRatio("#181411", "#fffaf5"),
      5,
    );
  });

  it("is 1:1 for identical colours", () => {
    expect(contrastRatio("#f0c24c", "#f0c24c")).toBeCloseTo(1, 5);
  });
});

describe("relativeLuminance", () => {
  it("is 0 for black and 1 for white", () => {
    expect(relativeLuminance("#000000")).toBe(0);
    expect(relativeLuminance("#ffffff")).toBeCloseTo(1, 5);
  });
});
