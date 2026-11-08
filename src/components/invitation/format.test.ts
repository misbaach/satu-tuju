import { describe, expect, it } from "vitest";
import { formatEventDate, formatTimeRange } from "./format";

describe("formatEventDate", () => {
  it("formats in Indonesian without shifting the day", () => {
    expect(formatEventDate("2026-12-12")).toBe("Sabtu, 12 Desember 2026");
  });
});

describe("formatTimeRange", () => {
  it("formats a start and end time", () => {
    expect(formatTimeRange("09:00", "11:30", "WIB")).toBe("09.00 – 11.30 WIB");
  });

  it('uses "selesai" when there is no end time', () => {
    expect(formatTimeRange("19:00:00", undefined, "WITA")).toBe(
      "19.00 – selesai WITA",
    );
  });
});
