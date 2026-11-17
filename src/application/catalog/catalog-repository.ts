import type { PackageFeatures } from "@/domain/catalog/layout-features";
import type { CatalogPackage } from "@/domain/catalog/package-catalog";
import type { LinkMode } from "@/domain/invitation/invitation-link";

export interface ThemeRecord {
  readonly code: string;
  readonly name: string;
  readonly layoutTemplate: unknown;
}

export type InvitationKind = "static" | "photo_web" | "custom";
export interface PackageOffer extends PackageFeatures, CatalogPackage {
  readonly invitationKind: InvitationKind;
  readonly linkMode: LinkMode;
  readonly blastQuota: number;
  readonly includesAdvancedMedia: boolean;
  readonly includesFullEditor: boolean;
  readonly priceIdr: number;
  readonly maxPhotos: number | null;
  readonly activeMonths: number | null;
  readonly includesFullMotion: boolean;
}

export interface CatalogRepository {
  listThemes(): Promise<readonly ThemeRecord[]>;
  findThemeByCode(code: string): Promise<ThemeRecord | null>;
  listPackages(): Promise<readonly PackageOffer[]>;
}
