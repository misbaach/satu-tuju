import { describe, expect, it } from "vitest";
import {
  briefInputFrom,
  briefPhotosBelongTo,
  invitationBriefSchema,
} from "./brief";
import { EMPTY_BRIEF } from "./brief-limits";

// One part of the brief on its own, checked by the same rules as the whole.
const briefCoupleSchema = invitationBriefSchema.pick({
  groom: true,
  bride: true,
  couple: true,
});
const briefCoverSchema = invitationBriefSchema.pick({ cover: true });
const briefOpeningSchema = invitationBriefSchema.pick({ opening: true });

const valid = {
  ...EMPTY_BRIEF,
  groom: {
    nickname: "Andi",
    fullName: "Andi Pratama",
    parents: "",
    instagram: "@andi.p",
  },
  bride: {
    nickname: "Ani",
    fullName: "Ani Lestari",
    parents: "",
    instagram: "",
  },
  events: [
    {
      ...EMPTY_BRIEF.events[0],
      date: "2026-12-12",
      startTime: "08:00",
      venue: "Masjid",
    },
  ],
};

describe("invitationBriefSchema", () => {
  it("accepts the minimum: both names and one event", () => {
    const brief = invitationBriefSchema.parse(valid);
    expect(brief.groom.instagram).toBe("andi.p");
    expect(brief.events).toHaveLength(1);
  });

  it("explains what is missing", () => {
    const result = invitationBriefSchema.safeParse(EMPTY_BRIEF);
    expect(result.success).toBe(false);
    const messages = result.error?.issues.map((issue) => issue.message) ?? [];
    expect(messages).toContain("Nama panggilan mempelai pria wajib diisi.");
    expect(messages).toContain("Tanggal acara wajib diisi.");
  });

  it("only accepts photos uploaded for this invitation", () => {
    const id = "30000000-0000-0000-0000-000000000001";
    const brief = invitationBriefSchema.parse({
      ...valid,
      photos: [{ path: `invitation-media/${id}/a.webp`, width: 1, height: 1 }],
    });
    expect(briefPhotosBelongTo(brief, id)).toBe(true);
    expect(
      briefPhotosBelongTo(brief, "30000000-0000-0000-0000-000000000002"),
    ).toBe(false);
  });
});

describe("briefInputFrom", () => {
  it("keeps a draft saved one part at a time and fills the rest with blanks", () => {
    const input = briefInputFrom({
      groom: { nickname: "Andi", fullName: "Andi Pratama", showParents: false },
      bride: { nickname: "Ani" },
      couple: { brideFirst: true },
    });
    expect(input.groom).toMatchObject({
      nickname: "Andi",
      showParents: false,
      photo: null,
    });
    expect(input.bride.showParents).toBe(true);
    expect(input.couple).toEqual({
      title: "",
      subtitle: "",
      brideFirst: true,
      showPhotos: true,
    });
    expect(input.events).toEqual(EMPTY_BRIEF.events);
  });

  it("reads a complete brief as the form edits it", () => {
    const input = briefInputFrom(valid);
    expect(input.groom.instagram).toBe("andi.p");
    expect(input.events).toHaveLength(1);
  });

  it("starts empty from nothing", () => {
    expect(briefInputFrom(null)).toEqual(EMPTY_BRIEF);
  });
});

describe("briefCoupleSchema", () => {
  it("needs both names but nothing about the events", () => {
    expect(
      briefCoupleSchema.safeParse({ groom: valid.groom, bride: valid.bride })
        .success,
    ).toBe(true);
    expect(
      briefCoupleSchema.safeParse({
        groom: { ...valid.groom, nickname: "" },
        bride: valid.bride,
      }).success,
    ).toBe(false);
  });

  it("checks the couple's profile photos belong to the invitation", () => {
    const id = "30000000-0000-0000-0000-000000000001";
    const couple = briefCoupleSchema.parse({
      groom: {
        ...valid.groom,
        photo: { path: `invitation-media/${id}/g.webp`, width: 1, height: 1 },
      },
      bride: valid.bride,
    });
    expect(briefPhotosBelongTo(couple, id)).toBe(true);
    expect(
      briefPhotosBelongTo(couple, "30000000-0000-0000-0000-000000000002"),
    ).toBe(false);
  });
});

describe("cover and opening screen", () => {
  const id = "30000000-0000-0000-0000-000000000001";
  const own = { path: `invitation-media/${id}/a.webp`, width: 1, height: 1 };
  const other = {
    path: "invitation-media/30000000-0000-0000-0000-000000000002/a.webp",
    width: 1,
    height: 1,
  };

  it("fills sensible defaults and checks the colours", () => {
    const opening = briefOpeningSchema.parse({}).opening;
    expect(opening).toMatchObject({
      show: true,
      buttonText: "Buka Undangan",
      effect: "none",
      effectIntensity: 3,
    });
    expect(
      briefOpeningSchema.safeParse({
        opening: { loading: { background: "merah" } },
      }).success,
    ).toBe(false);
    expect(
      briefOpeningSchema.safeParse({ opening: { buttonText: " " } }).success,
    ).toBe(false);
  });

  it("checks the cover and opening photos belong to the invitation", () => {
    const cover = briefCoverSchema.parse({ cover: { logo: own } });
    expect(briefPhotosBelongTo(cover, id)).toBe(true);
    const opening = briefOpeningSchema.parse({
      opening: { loading: { logo: other } },
    });
    expect(briefPhotosBelongTo(opening, id)).toBe(false);
  });

  it("keeps a valid draft part and resets a broken one", () => {
    const input = briefInputFrom({
      cover: { title: "The Wedding", showLogo: true },
      opening: { effect: "lava" },
    });
    expect(input.cover).toMatchObject({ title: "The Wedding", showLogo: true });
    expect(input.opening.effect).toBe("none");
  });
});
