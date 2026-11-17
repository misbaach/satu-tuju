/**
 * Price list "Satu Tuju": packages grouped in tiers, each with an ordered feature list.
 * The database stores the keys (packages.feature_keys) so the list can change without
 * a deploy; the labels live here so they stay consistent across pages.
 */

export const PACKAGE_TIERS = ["basic", "medium", "pro"] as const;
export type PackageTier = (typeof PACKAGE_TIERS)[number];

export function isPackageTier(value: string | null): value is PackageTier {
  return (PACKAGE_TIERS as readonly (string | null)[]).includes(value);
}

export const PACKAGE_TIER_LABELS: Readonly<Record<PackageTier, string>> = {
  basic: "Basic",
  medium: "Medium",
  pro: "Pro",
};

/** What a package needs to describe its features and price. */
export interface CatalogPackage {
  readonly code: string;
  readonly name: string;
  readonly tier: PackageTier | null;
  readonly priceIdr: number;
  readonly priceMaxIdr: number | null;
  readonly priceFrom: boolean;
  readonly selfCheckout: boolean;
  readonly featureKeys: readonly string[];
  readonly note: string | null;
  readonly blastQuota: number;
  readonly maxPhotos: number | null;
  readonly activeMonths: number | null;
}

type Label = string | ((pkg: CatalogPackage) => string);

function activePeriod(months: number | null): string {
  if (months === null) return "Masa aktif tanpa batas";
  if (months % 12 === 0) return `Masa aktif ${months / 12} tahun`;
  return `Masa aktif ${months} bulan`;
}

const FEATURE_LABELS: Readonly<Record<string, Label>> = {
  all_basic_designs: "Semua desain Basic",
  maps: "Maps lokasi",
  countdown: "Countdown timer",
  calendar: "Simpan ke kalender",
  music: "Musik otomatis",
  instagram: "Instagram mempelai",
  rsvp: "RSVP",
  rsvp_monitoring: "RSVP monitoring",
  rsvp_monitoring_full: "RSVP monitoring penuh",
  wishes: "Wedding wish",
  gift: "Amplop digital",
  gallery: (pkg) =>
    pkg.maxPhotos === null
      ? "Galeri foto"
      : `Galeri foto maks. ${pkg.maxPhotos} foto`,
  active_period: (pkg) => activePeriod(pkg.activeMonths),
  greet_guest: "Sapa tamu (nama di undangan)",
  wa_blast: (pkg) => `WA blast ${pkg.blastQuota} penerima`,
  love_story: "Love story",
  guest_entry: "Pengisian tamu undangan oleh tim",
  smart_reminder: "Smart reminder",
  video_gallery: "Galeri video (YouTube)",
  video_wishes: "Video wishes",
};

/** The package's features in its own order; unknown keys are skipped. */
export function packageFeatureLabels(pkg: CatalogPackage): string[] {
  return pkg.featureKeys.flatMap((key) => {
    const label = FEATURE_LABELS[key];
    if (label === undefined) return [];
    return [typeof label === "function" ? label(pkg) : label];
  });
}

export interface PackageTierGroup<P extends CatalogPackage = CatalogPackage> {
  /** Tier code, or the package code for a package without a tier. */
  readonly key: string;
  readonly title: string;
  readonly packages: readonly P[];
  /** Features of the tier (its packages share them). */
  readonly features: readonly string[];
  readonly note: string | null;
  /** Every package in the tier can be ordered online. */
  readonly selfCheckout: boolean;
  /** Lowest price in the tier, for "Mulai Rp…". */
  readonly lowestPriceIdr: number;
}

/** One card per tier, in the order the packages come in (sort_order). */
export function groupPackagesByTier<P extends CatalogPackage>(
  packages: readonly P[],
): PackageTierGroup<P>[] {
  const groups = new Map<string, P[]>();
  for (const pkg of packages) {
    const key = pkg.tier ?? pkg.code;
    groups.set(key, [...(groups.get(key) ?? []), pkg]);
  }
  return [...groups.entries()].map(([key, members]) => {
    const first = members[0] as P;
    return {
      key,
      title: first.tier ? PACKAGE_TIER_LABELS[first.tier] : first.name,
      packages: members,
      features: packageFeatureLabels(first),
      note: members.find((pkg) => pkg.note)?.note ?? null,
      selfCheckout: members.every((pkg) => pkg.selfCheckout),
      lowestPriceIdr: Math.min(...members.map((pkg) => pkg.priceIdr)),
    };
  });
}
