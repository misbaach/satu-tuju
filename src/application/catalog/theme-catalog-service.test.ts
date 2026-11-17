import { describe, expect, it } from "vitest";
import type {
  CatalogRepository,
  PackageOffer,
  ThemeRecord,
} from "./catalog-repository";
import {
  normalizePreviewGuestName,
  PREVIEW_GUEST_NAME_PLACEHOLDER,
  ThemeCatalogService,
} from "./theme-catalog-service";

const packages: PackageOffer[] = [
  {
    code: "basic",
    name: "Basic",
    sortOrder: 1,
    invitationKind: "static",
    linkMode: "public",
    blastQuota: 0,
    includesPhotos: false,
    includesCountdown: false,
    includesAdvancedMedia: false,
    includesFullEditor: false,
    priceIdr: 99_000,
    maxPhotos: null,
    activeMonths: null,
    tier: null,
    priceMaxIdr: null,
    priceFrom: false,
    selfCheckout: true,
    featureKeys: [],
    note: null,
    includesFullMotion: false,
  },
  {
    code: "premium",
    name: "Premium",
    sortOrder: 3,
    invitationKind: "custom",
    linkMode: "per_guest",
    blastQuota: 200,
    includesPhotos: true,
    includesCountdown: true,
    includesAdvancedMedia: true,
    includesFullEditor: true,
    priceIdr: 349_000,
    maxPhotos: null,
    activeMonths: null,
    tier: null,
    priceMaxIdr: null,
    priceFrom: false,
    selfCheckout: true,
    featureKeys: [],
    note: null,
    includesFullMotion: false,
  },
];

const themes: ThemeRecord[] = [
  {
    code: "minimalis",
    name: "Minimalis",
    layoutTemplate: {
      content: [{ type: "cover", props: { id: "c", title: "Rama & Sinta" } }],
    },
  },
  {
    code: "klasik",
    name: "Klasik",
    layoutTemplate: {
      content: [
        { type: "cover", props: { id: "c", title: "Andi & Ani" } },
        {
          type: "countdown",
          props: { id: "cd", target: "2026-12-12T09:00:00+07:00" },
        },
      ],
    },
  },
];

const catalog: CatalogRepository = {
  listThemes: async () => themes,
  findThemeByCode: async (code) =>
    themes.find((theme) => theme.code === code) ?? null,
  listPackages: async () => packages,
};

describe("ThemeCatalogService", () => {
  const service = new ThemeCatalogService(catalog);

  it("labels each theme with the cheapest package that supports it", async () => {
    const summaries = await service.listThemes();

    expect(
      summaries.map(({ code, coverTitle, minimumPackage }) => ({
        code,
        coverTitle,
        minimumPackage: minimumPackage?.code,
      })),
    ).toEqual([
      {
        code: "minimalis",
        coverTitle: "Rama & Sinta",
        minimumPackage: "basic",
      },
      { code: "klasik", coverTitle: "Andi & Ani", minimumPackage: "premium" },
    ]);
  });

  it("keeps the gallery listing free of block data", async () => {
    const [first] = await service.listThemes();
    expect(first).not.toHaveProperty("blocks");
  });

  it("returns the full layout for a preview", async () => {
    const preview = await service.getThemePreview("klasik");
    expect(preview?.blocks.map((block) => block.type)).toEqual([
      "cover",
      "countdown",
    ]);
    expect(preview?.features).toEqual({
      photos: false,
      countdown: true,
      guestResponses: false,
      video: false,
    });
  });

  it("builds the home catalog and hero from one listing", async () => {
    const home = await service.getHomeCatalog();

    expect(home.themes.map((theme) => theme.code)).toEqual([
      "minimalis",
      "klasik",
    ]);
    expect(home.offers).toEqual(packages);
    expect(home.hero?.code).toBe("minimalis");
    expect(home.hero?.blocks.map((block) => block.type)).toEqual(["cover"]);
  });

  it("returns null for an unknown theme", async () => {
    expect(await service.getThemePreview("tidak-ada")).toBeNull();
  });
});

describe("normalizePreviewGuestName", () => {
  it.each([
    [undefined, PREVIEW_GUEST_NAME_PLACEHOLDER],
    ["   ", PREVIEW_GUEST_NAME_PLACEHOLDER],
    ["  Budi Santoso ", "Budi Santoso"],
    ["x".repeat(80), "x".repeat(60)],
  ])("%s -> %s", (raw, expected) => {
    expect(normalizePreviewGuestName(raw)).toBe(expected);
  });
});
