import {
  detectLayoutFeatures,
  findMinimumPackage,
  type LayoutFeatures,
} from "@/domain/catalog/layout-features";
import type { Block } from "@/domain/invitation/layout";
import type { Theme } from "@/domain/invitation/theme";
import { parseThemeLook } from "@/domain/invitation/theme-look";
import type {
  CatalogRepository,
  PackageOffer,
  ThemeRecord,
} from "./catalog-repository";

export const PREVIEW_GUEST_NAME_PLACEHOLDER = "Nama Tamu";
const MAX_PREVIEW_GUEST_NAME_LENGTH = 60;

export interface PackageLabel {
  readonly code: string;
  readonly name: string;
  /** Price anchor shown on theme cards ("Mulai Rp…"). */
  readonly priceIdr: number;
}

export interface ThemeSummary {
  readonly code: string;
  readonly name: string;
  readonly theme: Theme;
  /** Title shown on the theme's cover, e.g. the sample couple's names. */
  readonly coverTitle: string;
  readonly features: LayoutFeatures;
  readonly minimumPackage: PackageLabel | null;
}

export interface ThemePreview extends ThemeSummary {
  readonly blocks: readonly Block[];
}

export interface HomeCatalog {
  readonly themes: readonly ThemeSummary[];
  readonly offers: readonly PackageOffer[];
  /** The first theme, ready to render as the home hero. */
  readonly hero: ThemePreview | null;
}

/** "Coba Nama Tamu": trims, caps the length, and falls back to a placeholder. */
export function normalizePreviewGuestName(raw: string | undefined): string {
  const name = (raw ?? "").trim().slice(0, MAX_PREVIEW_GUEST_NAME_LENGTH);
  return name || PREVIEW_GUEST_NAME_PLACEHOLDER;
}

export class ThemeCatalogService {
  constructor(private readonly catalog: CatalogRepository) {}

  async listThemes(): Promise<readonly ThemeSummary[]> {
    const [themes, packages] = await Promise.all([
      this.catalog.listThemes(),
      this.catalog.listPackages(),
    ]);
    return themes.map((record) => describeTheme(record, packages).summary);
  }

  /** "Bandingkan Paket": active packages in catalogue order. */
  listPackageOffers(): Promise<readonly PackageOffer[]> {
    return this.catalog.listPackages();
  }

  /** Home page: summaries, offers and the hero preview from one pair of reads. */
  async getHomeCatalog(): Promise<HomeCatalog> {
    const [themes, offers] = await Promise.all([
      this.catalog.listThemes(),
      this.catalog.listPackages(),
    ]);
    const described = themes.map((record) => describeTheme(record, offers));
    const [first] = described;
    return {
      themes: described.map(({ summary }) => summary),
      offers,
      hero: first ? { ...first.summary, blocks: first.blocks } : null,
    };
  }

  async getThemePreview(code: string): Promise<ThemePreview | null> {
    const [record, packages] = await Promise.all([
      this.catalog.findThemeByCode(code),
      this.catalog.listPackages(),
    ]);
    if (!record) {
      return null;
    }
    const { summary, blocks } = describeTheme(record, packages);
    return { ...summary, blocks };
  }
}

function describeTheme(
  record: ThemeRecord,
  packages: readonly PackageOffer[],
): { summary: ThemeSummary; blocks: readonly Block[] } {
  const { theme, blocks, coverTitle } = parseThemeLook(
    record.layoutTemplate,
    record.name,
  );
  const features = detectLayoutFeatures(blocks);
  const minimumPackage = findMinimumPackage(features, packages);
  return {
    summary: {
      code: record.code,
      name: record.name,
      theme,
      coverTitle,
      features,
      minimumPackage: minimumPackage
        ? {
            code: minimumPackage.code,
            name: minimumPackage.name,
            priceIdr: minimumPackage.priceIdr,
          }
        : null,
    },
    blocks,
  };
}
