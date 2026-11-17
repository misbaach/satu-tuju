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

  it("reads a WhatsApp number written after a comma", () => {
    const parsed = parseGuestNames(
      [
        "Bapak Andi Pratama, 0812-3456-7890",
        "Andy & Zhea",
        "Keluarga Budi, S.H.",
        "Rina, 12",
      ].join("\n"),
    );
    expect(parsed.guests).toEqual([
      { name: "Bapak Andi Pratama", phoneNumber: "6281234567890" },
      { name: "Andy & Zhea", phoneNumber: null },
      { name: "Keluarga Budi, S.H.", phoneNumber: null },
      { name: "Rina, 12", phoneNumber: null },
    ]);
    expect(parsed.invalidPhones).toEqual([]);
  });

  it("keeps the name when its number cannot be read", () => {
    const parsed = parseGuestNames("Andi, 1234567");
    expect(parsed.guests).toEqual([{ name: "Andi", phoneNumber: null }]);
    expect(parsed.invalidPhones).toEqual(["Andi"]);
  });
});
