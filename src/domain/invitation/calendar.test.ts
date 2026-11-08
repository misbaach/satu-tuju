import { describe, expect, it } from "vitest";
import { googleCalendarUrl } from "./calendar";

describe("googleCalendarUrl", () => {
  it("fills in the event in UTC, from the event's own time zone", () => {
    const url = new URL(
      googleCalendarUrl({
        title: "Resepsi · Andi & Ani",
        date: "2026-12-12",
        startTime: "11:00",
        endTime: "14:00",
        timeZone: "WITA",
        location: "Gedung Serbaguna, Jl. Merdeka 1",
      }) ?? "",
    );
    expect(url.origin).toBe("https://calendar.google.com");
    expect(url.searchParams.get("text")).toBe("Resepsi · Andi & Ani");
    expect(url.searchParams.get("dates")).toBe(
      "20261212T030000Z/20261212T060000Z",
    );
    expect(url.searchParams.get("location")).toBe(
      "Gedung Serbaguna, Jl. Merdeka 1",
    );
  });

  it("lasts two hours when there is no end time", () => {
    const url = new URL(
      googleCalendarUrl({
        title: "Akad",
        date: "2026-12-12",
        startTime: "08:00",
        endTime: "",
        timeZone: "WIB",
        location: "Masjid Raya",
      }) ?? "",
    );
    expect(url.searchParams.get("dates")).toBe(
      "20261212T010000Z/20261212T030000Z",
    );
  });

  it("gives nothing for a date it cannot read", () => {
    expect(
      googleCalendarUrl({
        title: "Akad",
        date: "",
        startTime: "08:00",
        timeZone: "WIB",
        location: "",
      }),
    ).toBeNull();
  });
});
