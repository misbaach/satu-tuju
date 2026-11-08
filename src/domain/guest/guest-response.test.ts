import { describe, expect, it } from "vitest";
import { rsvpInputSchema, wishInputSchema } from "./guest-response";

describe("rsvpInputSchema", () => {
  it("keeps the head count for attending guests", () => {
    expect(rsvpInputSchema.parse({ status: "attending", pax: "2" })).toEqual({
      status: "attending",
      pax: 2,
      events: [],
    });
  });

  it("defaults to one person and drops the count when not attending", () => {
    expect(rsvpInputSchema.parse({ status: "attending" }).pax).toBe(1);
    expect(
      rsvpInputSchema.parse({ status: "not_attending", pax: "3" }).pax,
    ).toBeNull();
  });

  it("rejects an unknown answer or an unrealistic head count", () => {
    expect(rsvpInputSchema.safeParse({ status: "maybe" }).success).toBe(false);
    expect(
      rsvpInputSchema.safeParse({ status: "attending", pax: "50" }).success,
    ).toBe(false);
  });
});

describe("wishInputSchema", () => {
  it("trims the message and refuses empty ones", () => {
    expect(wishInputSchema.parse({ message: "  Selamat!  " }).message).toBe(
      "Selamat!",
    );
    expect(wishInputSchema.safeParse({ message: "   " }).success).toBe(false);
  });
});

describe("rsvpInputSchema events", () => {
  it("keeps the chosen events once each, only for attending guests", () => {
    expect(
      rsvpInputSchema.parse({
        status: "attending",
        pax: "1",
        events: ["Akad", "Resepsi", "Akad"],
      }).events,
    ).toEqual(["Akad", "Resepsi"]);
    expect(
      rsvpInputSchema.parse({ status: "not_attending", events: ["Akad"] })
        .events,
    ).toEqual([]);
  });
});
