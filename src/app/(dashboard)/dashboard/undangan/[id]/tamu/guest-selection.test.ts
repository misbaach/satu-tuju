import { describe, expect, it } from "vitest";
import type { GuestView } from "@/application/guest/guest-repository";
import { commonGroupOf, emailHrefFor, shareHrefFor } from "./guest-selection";

function guest(fields: Partial<GuestView> = {}): GuestView {
  return {
    id: "g-1",
    name: "Andi",
    phoneNumber: null,
    groupName: null,
    email: null,
    description: null,
    category: "regular",
    sortCode: null,
    eventTitles: null,
    invitationSentAt: null,
    openCount: 0,
    lastOpenedAt: null,
    accessToken: "token",
    rsvp: null,
    createdAt: "2026-11-01T03:00:00Z",
    ...fields,
  };
}

/** Characterization: what the guest list does with the ticked guests. */
describe("shareHrefFor", () => {
  it("is the share page limited to the ticked guests", () => {
    expect(
      shareHrefFor("inv-1", [guest({ id: "a" }), guest({ id: "b" })]),
    ).toBe("/dashboard/undangan/inv-1/bagikan?tamu=a%2Cb");
  });
});

describe("emailHrefFor", () => {
  it("writes one mail with every ticked guest that has an email in BCC", () => {
    const href = emailHrefFor(
      [
        guest({ email: "andi@contoh.test" }),
        guest({ email: null }),
        guest({ email: "budi@contoh.test" }),
      ],
      "Raka & Sinta",
    );
    expect(href).toBe(
      `mailto:?bcc=${encodeURIComponent("andi@contoh.test,budi@contoh.test")}` +
        `&subject=${encodeURIComponent("Undangan Pernikahan Raka & Sinta")}` +
        `&body=${encodeURIComponent("Halo,\n\nBerikut kami kirimkan undangan pernikahan kami. Terima kasih.")}`,
    );
  });

  it("drops the trailing space when the couple has no names yet", () => {
    const href = emailHrefFor([guest({ email: "andi@contoh.test" })], "");
    expect(new URL(href ?? "").searchParams.get("subject")).toBe(
      "Undangan Pernikahan",
    );
  });

  it("is null when no ticked guest has an email", () => {
    expect(emailHrefFor([guest(), guest({ email: "" })], "Raka")).toBeNull();
  });
});

describe("commonGroupOf", () => {
  it("is the group the ticked guests share", () => {
    expect(
      commonGroupOf(
        [guest({ groupName: "Keluarga" }), guest({ groupName: "Keluarga" })],
        "",
      ),
    ).toBe("Keluarga");
  });

  it("falls back when the groups differ, or nothing is ticked", () => {
    const mixed = [
      guest({ groupName: "Keluarga" }),
      guest({ groupName: "Teman" }),
    ];
    expect(commonGroupOf(mixed, "Kantor")).toBe("Kantor");
    expect(commonGroupOf([], "Kantor")).toBe("Kantor");
  });

  it("falls back when the shared group is none", () => {
    expect(commonGroupOf([guest(), guest()], "Kantor")).toBe("Kantor");
  });
});
