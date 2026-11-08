import { describe, expect, it } from "vitest";
import { normalizePhoneNumber } from "./phone-number";

describe("normalizePhoneNumber", () => {
  it.each([
    ["081234567890", "6281234567890"],
    ["0812-3456-7890", "6281234567890"],
    ["0812 3456 7890", "6281234567890"],
    ["+62 812 3456 7890", "6281234567890"],
    ["+62 (812) 3456.7890", "6281234567890"],
    ["6281234567890", "6281234567890"],
    ["81234567890", "6281234567890"],
    ["+60 12 345 6789", "60123456789"],
    ["  0812345678  ", "62812345678"],
  ])("%s -> %s", (raw, expected) => {
    expect(normalizePhoneNumber(raw)).toBe(expected);
  });

  it.each([
    "",
    "bukan nomor",
    "0812-abc",
    "12345",
    "1234567890123",
    "0812345678901234567",
    "++6281234567890",
  ])("rejects %j", (raw) => {
    expect(normalizePhoneNumber(raw)).toBeNull();
  });
});
