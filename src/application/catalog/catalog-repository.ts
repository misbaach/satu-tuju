import type { PackageFeatures } from "@/domain/catalog/layout-features";
import type { LinkMode } from "@/domain/invitation/invitation-link";

export interface ThemeRecord {
  readonly code: string;
  readonly name: string;
  /** Raw stored layout; parsed and validated by the domain. */
  readonly layoutTemplate: unknown;
}

/** Mirrors the `invitation_kind` enum in the database. */
export type InvitationKind = "static" | "photo_web" | "custom";

/** Everything the public "Bandingkan Paket" page shows about a package. */
export interface PackageOffer extends PackageFeatures {
  readonly invitationKind: InvitationKind;
  readonly linkMode: LinkMode;
  readonly blastQuota: number;
  readonly includesAdvancedMedia: boolean;
  readonly includesFullEditor: boolean;
  readonly priceIdr: number;
  /** Gallery photos included; null: no package limit. */
  readonly maxPhotos: number | null;
  /** "Masa aktif" in months from payment; null: no end date. */
  readonly activeMonths: number | null;
}

/** Public catalogue: active themes and packages (readable by anonymous visitors). */
export interface CatalogRepository {
  listThemes(): Promise<readonly ThemeRecord[]>;
  findThemeByCode(code: string): Promise<ThemeRecord | null>;
  listPackages(): Promise<readonly PackageOffer[]>;
}
