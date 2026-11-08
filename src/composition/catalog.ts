import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { PackageOffer } from "@/application/catalog/catalog-repository";
import {
  type HomeCatalog,
  ThemeCatalogService,
  type ThemePreview,
  type ThemeSummary,
} from "@/application/catalog/theme-catalog-service";
import type { OrderablePackageOption } from "@/application/order/order-repository";
import { buildWhatsAppChatUrl } from "@/domain/messaging/whatsapp-link";
import { env } from "@/infrastructure/env";
import { createSupabasePublicClient } from "@/infrastructure/supabase/public-client";
import { SupabaseCatalogRepository } from "@/infrastructure/supabase/supabase-catalog-repository";
import { SupabaseOrderablePackageRepository } from "@/infrastructure/supabase/supabase-order-repository";

/** Revalidate after admins change themes or packages. */
export const CATALOG_CACHE_TAG = "catalog";

function createService(): ThemeCatalogService {
  return new ThemeCatalogService(
    new SupabaseCatalogRepository(createSupabasePublicClient()),
  );
}

export async function listGalleryThemes(): Promise<readonly ThemeSummary[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(CATALOG_CACHE_TAG);
  return createService().listThemes();
}

export async function listPackageOffers(): Promise<readonly PackageOffer[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(CATALOG_CACHE_TAG);
  return createService().listPackageOffers();
}

export async function listHomeCatalog(): Promise<HomeCatalog> {
  "use cache";
  cacheLife("hours");
  cacheTag(CATALOG_CACHE_TAG);
  return createService().getHomeCatalog();
}

/** Packages do not depend on the signed-in customer, so the account page reuses them. */
export async function listOrderablePackages(): Promise<
  readonly OrderablePackageOption[]
> {
  "use cache";
  cacheLife("hours");
  cacheTag(CATALOG_CACHE_TAG);
  return new SupabaseOrderablePackageRepository(
    createSupabasePublicClient(),
  ).listActive();
}

export async function getThemePreview(
  code: string,
): Promise<ThemePreview | null> {
  "use cache";
  cacheLife("hours");
  cacheTag(CATALOG_CACHE_TAG);
  return createService().getThemePreview(code);
}

function adminChatUrl(message: string): string | null {
  return env.adminWhatsAppNumber
    ? buildWhatsAppChatUrl(env.adminWhatsAppNumber, message)
    : null;
}

/** "Tanya admin" about one invitation that the team is working on. */
export function getInvitationHelpChatUrl(link: string): string | null {
  return adminChatUrl(
    `Halo admin, saya ingin bertanya tentang undangan saya (${link}).`,
  );
}

/** "Tanya admin" about one order, on the payment page. */
export function getOrderHelpChatUrl(orderId: string): string | null {
  return adminChatUrl(
    `Halo admin, saya ingin bertanya tentang pesanan ${orderId.slice(0, 8)}.`,
  );
}

/** "Konsultasi & Pesan via Admin" for a package, optionally with a theme in mind. */
export function getOrderPackageChatUrl(
  packageName: string,
  themeName?: string,
): string | null {
  return adminChatUrl(
    themeName
      ? `Halo admin, saya ingin konsultasi untuk paket undangan ${packageName} dengan tema ${themeName}.`
      : `Halo admin, saya ingin konsultasi untuk paket undangan ${packageName}.`,
  );
}

/** General "Konsultasi via WhatsApp" when the visitor has not picked a theme or package yet. */
export function getConsultationChatUrl(): string | null {
  return adminChatUrl(
    "Halo admin, saya ingin konsultasi tentang undangan digital pernikahan.",
  );
}
