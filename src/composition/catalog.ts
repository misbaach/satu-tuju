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

/**
 * "Kirim data lewat WhatsApp": the team fills in the invitation data, so the message
 * already lists what to send; the customer only completes each line.
 */
export function getInvitationDataChatUrl(
  link: string,
  checklist: readonly string[],
): string | null {
  return adminChatUrl(
    [
      `Halo admin, berikut data untuk undangan saya (${link}):`,
      "",
      ...checklist.map((item) => `- ${item}: `),
    ].join("\n"),
  );
}

/** "Tanya admin" about one order, on the payment page. */
/** "Minta revisi ke admin": a fix to the data the team filled in. */
export function getInvitationRevisionChatUrl(link: string): string | null {
  return adminChatUrl(
    `Halo admin, saya ingin minta revisi data undangan saya (${link}):
- `,
  );
}

/** "Kabari admin": two orders of the same package, probably one by mistake. */
export function getDuplicateOrderChatUrl(
  packageName: string,
  orderIds: readonly string[],
): string | null {
  const numbers = orderIds.map((id) => `#${id.slice(0, 8)}`).join(" dan ");
  return adminChatUrl(
    `Halo admin, saya punya ${orderIds.length} pesanan ${packageName} (${numbers}). Sepertinya ada yang terdobel, mohon dibantu cek.`,
  );
}

export function getOrderHelpChatUrl(orderId: string): string | null {
  return adminChatUrl(
    `Halo admin, saya ingin bertanya tentang pesanan ${orderId.slice(0, 8)}.`,
  );
}

/** "Konsultasi & Pesan via Admin" for a package, optionally with a theme in mind. */
/** "Tanya soal upgrade": from the package the customer has to a bigger one. */
export function getUpgradeChatUrl(packageName: string): string | null {
  return adminChatUrl(
    `Halo admin, saya pakai paket ${packageName} dan ingin tanya soal upgrade paket.`,
  );
}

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
