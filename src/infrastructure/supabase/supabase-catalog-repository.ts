import type {
  CatalogRepository,
  PackageOffer,
  ThemeRecord,
} from "@/application/catalog/catalog-repository";
import { isPackageTier } from "@/domain/catalog/package-catalog";
import { failure } from "./failure";
import type { AppSupabaseClient } from "./server-client";

const THEME_COLUMNS = "code, name, layout_template";

function toThemeRecord(row: {
  code: string;
  name: string;
  layout_template: unknown;
}): ThemeRecord {
  return {
    code: row.code,
    name: row.name,
    layoutTemplate: row.layout_template,
  };
}

export class SupabaseCatalogRepository implements CatalogRepository {
  constructor(private readonly supabase: AppSupabaseClient) {}

  private themes() {
    return this.supabase
      .from("library_items")
      .select(THEME_COLUMNS)
      .eq("kind", "theme")
      .eq("is_active", true)
      .eq("available_to_customers", true);
  }

  async listThemes(): Promise<readonly ThemeRecord[]> {
    const { data, error } = await this.themes().order("sort_order");
    if (error) {
      throw failure("memuat daftar tema", error.message, error);
    }
    return data.map(toThemeRecord);
  }

  async findThemeByCode(code: string): Promise<ThemeRecord | null> {
    const { data, error } = await this.themes()
      .eq("code", code)
      .limit(1)
      .maybeSingle();
    if (error) {
      throw failure(`memuat tema "${code}"`, error.message, error);
    }
    return data ? toThemeRecord(data) : null;
  }

  async listPackages(): Promise<readonly PackageOffer[]> {
    const { data, error } = await this.supabase
      .from("packages")
      .select(
        "code, name, sort_order, invitation_kind, link_mode, blast_quota, includes_photos, includes_countdown, includes_advanced_media, includes_full_editor, price_idr, max_photos, active_months, tier, price_max_idr, price_from, self_checkout, feature_keys, note, includes_full_motion",
      )
      .eq("is_active", true)
      .order("sort_order");
    if (error) {
      throw failure("memuat daftar paket", error.message, error);
    }
    return data.map((row) => ({
      code: row.code,
      name: row.name,
      sortOrder: row.sort_order,
      invitationKind: row.invitation_kind,
      linkMode: row.link_mode,
      blastQuota: row.blast_quota,
      includesPhotos: row.includes_photos,
      includesCountdown: row.includes_countdown,
      includesAdvancedMedia: row.includes_advanced_media,
      includesFullEditor: row.includes_full_editor,
      priceIdr: row.price_idr,
      maxPhotos: row.max_photos,
      activeMonths: row.active_months,
      tier: isPackageTier(row.tier) ? row.tier : null,
      priceMaxIdr: row.price_max_idr,
      priceFrom: row.price_from,
      selfCheckout: row.self_checkout,
      featureKeys: row.feature_keys,
      note: row.note,
      includesFullMotion: row.includes_full_motion,
    }));
  }
}
