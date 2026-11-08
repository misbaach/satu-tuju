import { describe, expect, it } from "vitest";
import {
  formatDateTime,
  formatNumber,
  formatPhoneNumber,
  formatRupiah,
} from "./format";

describe("formatRupiah", () => {
  it("formats whole rupiah without decimals", () => {
    expect(formatRupiah(349_000).replace(/\s/g, " ")).toBe("Rp 349.000");
  });
});

describe("formatDateTime", () => {
  it("shows the time in WIB regardless of the server timezone", () => {
    expect(formatDateTime("2026-10-27T03:30:00Z")).toBe(
      "27 Okt 2026, 10.30 WIB",
    );
  });
});

describe("formatPhoneNumber", () => {
  it.each([
    ["6281234567890", "+62 812-3456-7890"],
    ["62812345678", "+62 812-3456-78"],
    ["60123456789", "+60123456789"],
  ])("%s -> %s", (digits, expected) => {
    expect(formatPhoneNumber(digits)).toBe(expected);
  });
});

describe("formatNumber", () => {
  it("uses Indonesian thousand separators", () => {
    expect(formatNumber(1200)).toBe("1.200");
  });
});
