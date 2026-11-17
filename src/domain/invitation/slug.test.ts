import { describe, expect, it } from "vitest";
import { coupleSlugCandidates, isGeneratedSlug } from "./slug";

describe("isGeneratedSlug", () => {
  it("recognises the name a new invitation gets", () => {
    expect(isGeneratedSlug("undangan-ede705b659")).toBe(true);
    expect(isGeneratedSlug("opie-rena")).toBe(false);
    expect(isGeneratedSlug("undangan-opie")).toBe(false);
  });
});

describe("coupleSlugCandidates", () => {
  it("names the link after the couple, then numbers it", () => {
    expect(coupleSlugCandidates("Opie", "Rena", 3)).toEqual([
      "opie-rena",
      "opie-rena-2",
      "opie-rena-3",
    ]);
  });

  it("simplifies accents and symbols", () => {
    expect(coupleSlugCandidates("Andé", "Zhea & Co", 1)).toEqual([
      "ande-zhea-co",
    ]);
  });

  it("gives nothing usable for empty names", () => {
    expect(coupleSlugCandidates("", "", 2)).toEqual([]);
  });
});
