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

export const PREVIEW_GUEST_NAME_PLACEHOLDER = "Tamu Undangan";
const MAX_PREVIEW_GUEST_NAME_LENGTH = 60;

export interface PackageLabel {
  readonly code: string;
  readonly name: string;
  readonly priceIdr: number;
}

export interface ThemeSummary {
  readonly code: string;
  readonly name: string;
  readonly theme: Theme;
  readonly coverTitle: string;
  readonly features: LayoutFeatures;
  readonly minimumPackage: PackageLabel | null;
  /** The theme's own cover, shown in a phone frame in the gallery. */
  readonly cover: Block | null;
}

export interface ThemePreview extends ThemeSummary {
  readonly blocks: readonly Block[];
}

export interface HomeCatalog {
  readonly themes: readonly ThemeSummary[];
  readonly offers: readonly PackageOffer[];
  readonly hero: ThemePreview | null;
}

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

  listPackageOffers(): Promise<readonly PackageOffer[]> {
    return this.catalog.listPackages();
  }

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
  const minimumPackage =
    findMinimumPackage(
      features,
      packages.filter((pkg) => pkg.selfCheckout),
    ) ?? findMinimumPackage(features, packages);
  return {
    summary: {
      code: record.code,
      name: record.name,
      theme,
      coverTitle,
      features,
      cover: blocks.find((block) => block.type === "cover") ?? null,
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
