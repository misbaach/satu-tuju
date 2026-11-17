import { describe, expect, it } from "vitest";
import {
  type CatalogPackage,
  groupPackagesByTier,
  packageFeatureLabels,
} from "./package-catalog";

const basic: CatalogPackage = {
  code: "basic",
  name: "Basic Standard Motion",
  tier: "basic",
  priceIdr: 125_000,
  priceMaxIdr: null,
  priceFrom: false,
  selfCheckout: true,
  featureKeys: ["maps", "gallery", "active_period", "unknown_key"],
  note: "Beda motion saja.",
  blastQuota: 0,
  maxPhotos: 10,
  activeMonths: 3,
};
const basicFull: CatalogPackage = {
  ...basic,
  code: "basic_full_motion",
  name: "Basic Full Motion",
  priceIdr: 250_000,
};
const pro: CatalogPackage = {
  ...basic,
  code: "pro",
  name: "Premium Guest Management",
  tier: "pro",
  priceIdr: 750_000,
  priceFrom: true,
  selfCheckout: false,
  featureKeys: ["wa_blast", "gallery", "active_period"],
  note: null,
  blastQuota: 150,
  maxPhotos: 20,
  activeMonths: 12,
};

describe("packageFeatureLabels", () => {
  it("fills in numbers and skips unknown keys", () => {
    expect(packageFeatureLabels(basic)).toEqual([
      "Maps lokasi",
      "Galeri foto maks. 10 foto",
      "Masa aktif 3 bulan",
    ]);
    expect(packageFeatureLabels(pro)).toEqual([
      "WA blast 150 penerima",
      "Galeri foto maks. 20 foto",
      "Masa aktif 1 tahun",
    ]);
  });
});

describe("groupPackagesByTier", () => {
  it("puts variants of a tier on one card", () => {
    const groups = groupPackagesByTier([basic, basicFull, pro]);
    expect(groups.map((group) => group.title)).toEqual(["Basic", "Pro"]);
    expect(groups[0]).toMatchObject({
      packages: [basic, basicFull],
      note: "Beda motion saja.",
      selfCheckout: true,
      lowestPriceIdr: 125_000,
    });
    expect(groups[1]).toMatchObject({ selfCheckout: false });
  });

  it("shows a package without a tier on its own card", () => {
    const groups = groupPackagesByTier([{ ...basic, tier: null }]);
    expect(groups[0]).toMatchObject({
      key: "basic",
      title: "Basic Standard Motion",
    });
  });
});
