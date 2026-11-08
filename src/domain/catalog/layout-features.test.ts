import { describe, expect, it } from "vitest";
import { parseLayout } from "@/domain/invitation/layout";
import {
  detectLayoutFeatures,
  findMinimumPackage,
  type PackageFeatures,
} from "./layout-features";

const photo = { path: "library-assets/demo/a.webp", width: 800, height: 600 };

function blocksOf(content: unknown[]) {
  return parseLayout({ content }).blocks;
}

describe("detectLayoutFeatures", () => {
  it("reports no gated features for a text-only layout", () => {
    const blocks = blocksOf([
      { type: "cover", props: { id: "c", title: "A & B" } },
    ]);
    expect(detectLayoutFeatures(blocks)).toEqual({
      photos: false,
      countdown: false,
      guestResponses: false,
      video: false,
    });
  });

  it.each([
    ["gallery", { type: "gallery", props: { id: "g", photos: [{ photo }] } }],
    [
      "story chapter",
      {
        type: "story",
        props: { id: "s", chapters: [{ title: "Awal", body: "…", photo }] },
      },
    ],
    [
      "cover background",
      {
        type: "cover",
        props: { id: "c", title: "A & B", backgroundImage: photo },
      },
    ],
    [
      "couple photo",
      {
        type: "couple",
        props: {
          id: "p",
          partners: [{ name: "A", photo }, { name: "B" }],
        },
      },
    ],
  ])("detects photos from a %s", (_label, block) => {
    expect(detectLayoutFeatures(blocksOf([block])).photos).toBe(true);
  });

  it("detects a countdown", () => {
    const blocks = blocksOf([
      {
        type: "countdown",
        props: { id: "cd", target: "2026-12-12T09:00:00+07:00" },
      },
    ]);
    expect(detectLayoutFeatures(blocks).countdown).toBe(true);
  });

  it.each(["rsvp", "wishes"])("detects guest responses from %s", (type) => {
    expect(
      detectLayoutFeatures(blocksOf([{ type, props: { id: "r" } }]))
        .guestResponses,
    ).toBe(true);
  });
});

describe("findMinimumPackage", () => {
  const packages: PackageFeatures[] = [
    {
      code: "premium",
      name: "Premium",
      sortOrder: 3,
      includesPhotos: true,
      includesCountdown: true,
      includesAdvancedMedia: true,
      linkMode: "per_guest",
    },
    {
      code: "basic",
      name: "Basic",
      sortOrder: 1,
      includesPhotos: false,
      includesCountdown: false,
      includesAdvancedMedia: false,
      linkMode: "public",
    },
    {
      code: "assisted",
      name: "Assisted",
      sortOrder: 2,
      includesPhotos: true,
      includesCountdown: false,
      includesAdvancedMedia: false,
      linkMode: "per_guest",
    },
  ];

  it.each([
    [
      { photos: false, countdown: false, guestResponses: false, video: false },
      "basic",
    ],
    [
      { photos: true, countdown: false, guestResponses: false, video: false },
      "assisted",
    ],
    // RSVP and wishes work on the shared link too (guests type their name).
    [
      { photos: false, countdown: false, guestResponses: true, video: false },
      "basic",
    ],
    [
      { photos: false, countdown: true, guestResponses: false, video: false },
      "premium",
    ],
    [
      { photos: true, countdown: true, guestResponses: true, video: false },
      "premium",
    ],
    [
      { photos: false, countdown: false, guestResponses: false, video: true },
      "premium",
    ],
  ])("%o needs %s", (features, expected) => {
    expect(findMinimumPackage(features, packages)?.code).toBe(expected);
  });

  it("returns null when no package covers the features", () => {
    expect(
      findMinimumPackage(
        { photos: true, countdown: true, guestResponses: false, video: false },
        [packages[1] as PackageFeatures],
      ),
    ).toBeNull();
  });
});
