import { describe, expect, it } from "vitest";
import {
  MAX_GUEST_NAME_LENGTH,
  MAX_NAMES_PER_ADD,
  parseGuestNames,
} from "./guest-names";

describe("parseGuestNames", () => {
  it("takes one name per line and skips empty lines", () => {
    expect(parseGuestNames("Andi\n\n  Budi   Santoso \r\nCitra").names).toEqual(
      ["Andi", "Budi Santoso", "Citra"],
    );
  });

  it("removes list markers pasted from notes", () => {
    expect(parseGuestNames("1. Andi\n2) Budi\n- Citra\n• Dewi").names).toEqual([
      "Andi",
      "Budi",
      "Citra",
      "Dewi",
    ]);
  });

  it("puts the sapaan in front, once", () => {
    expect(parseGuestNames("Andi\nBapak Budi\nbapak", "Bapak").names).toEqual([
      "Bapak Andi",
      "Bapak Budi",
      "bapak",
    ]);
  });

  it("drops duplicates, ignoring case", () => {
    expect(parseGuestNames("Andi\nandi\nANDI").names).toEqual(["Andi"]);
  });

  it("leaves out names too long for the link", () => {
    const long = "A".repeat(MAX_GUEST_NAME_LENGTH + 1);
    const parsed = parseGuestNames(`Andi\n${long}`);
    expect(parsed.names).toEqual(["Andi"]);
    expect(parsed.tooLong).toEqual([long]);
  });

  it("stops at the per-add limit", () => {
    const text = Array.from(
      { length: MAX_NAMES_PER_ADD + 5 },
      (_, i) => `Tamu ${i}`,
    ).join("\n");
    const parsed = parseGuestNames(text);
    expect(parsed.names).toHaveLength(MAX_NAMES_PER_ADD);
    expect(parsed.truncated).toBe(true);
  });
});
