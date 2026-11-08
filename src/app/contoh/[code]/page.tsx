import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { firstSearchParam } from "@/app/_shared/search-params";
import {
  normalizePreviewGuestName,
  PREVIEW_GUEST_NAME_PLACEHOLDER,
} from "@/application/catalog/theme-catalog-service";
import { FeatureBadges } from "@/components/catalog/feature-badges";
import { InvitationView } from "@/components/invitation/invitation-view";
import { BUTTON_CLASSES } from "@/components/ui/button-styles";
import { PUBLIC_ASSET_BASE_URL } from "@/composition/assets";
import {
  getOrderPackageChatUrl,
  getThemePreview,
  listPackageOffers,
} from "@/composition/catalog";
import {
  customerNewOrderPath,
  PREVIEW_GUEST_NAME_PARAM,
  ROUTES,
} from "@/config/routes";
import { GuestNameForm } from "./guest-name-form";

export const metadata: Metadata = { title: "Pratinjau Tema" };

/** Blocking render (see src/app/u/[slug]/page.tsx): the data is fast, a streamed fallback is not. */
export const instant = false;

export default function ThemePreviewPage(props: PageProps<"/contoh/[code]">) {
  return <ThemePreview {...props} />;
}

async function ThemePreview({
  params,
  searchParams,
}: PageProps<"/contoh/[code]">) {
  const [{ code }, query] = await Promise.all([params, searchParams]);
  const [preview, offers] = await Promise.all([
    getThemePreview(code),
    listPackageOffers(),
  ]);
  if (!preview) {
    notFound();
  }
  const guestName = normalizePreviewGuestName(
    firstSearchParam(query[PREVIEW_GUEST_NAME_PARAM]),
  );
  // Ordering online starts from the cheapest fitting package; WhatsApp keeps the theme context.
  const orderPackage = preview.minimumPackage ?? offers[0];
  const chatUrl = orderPackage
    ? getOrderPackageChatUrl(orderPackage.name, preview.name)
    : null;
  const orderHref = customerNewOrderPath(orderPackage?.code ?? "");

  return (
    <div className="pb-48">
      <header className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-line bg-surface px-4 py-2">
        <Link
          href={ROUTES.gallery}
          className="inline-flex min-h-11 items-center text-sm text-ink underline underline-offset-4"
        >
          ← Semua tema
        </Link>
        <div className="flex min-w-0 flex-1 flex-wrap items-center justify-end gap-2">
          <h1 className="truncate text-sm font-semibold text-ink">
            {preview.name}
          </h1>
          <div className="w-full sm:w-auto">
            <FeatureBadges
              features={preview.features}
              minimumPackage={preview.minimumPackage}
            />
          </div>
        </div>
      </header>

      <InvitationView
        theme={preview.theme}
        blocks={preview.blocks}
        context={{ assetBaseUrl: PUBLIC_ASSET_BASE_URL, guestName }}
      />

      <aside className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-surface px-4 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <div className="mx-auto max-w-md space-y-2">
          <GuestNameForm
            themeCode={preview.code}
            currentName={
              guestName === PREVIEW_GUEST_NAME_PLACEHOLDER ? "" : guestName
            }
          />
          {orderPackage ? (
            <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
              <Link href={orderHref} className={BUTTON_CLASSES.primary}>
                Pesan paket {orderPackage.name}
              </Link>
              {chatUrl ? (
                <a
                  href={chatUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`${BUTTON_CLASSES.quiet} justify-center`}
                >
                  Tanya admin
                  <span className="sr-only"> (WhatsApp, tab baru)</span>
                </a>
              ) : null}
            </div>
          ) : (
            <Link href={ROUTES.packages} className={BUTTON_CLASSES.primary}>
              Lihat paket
            </Link>
          )}
        </div>
      </aside>
    </div>
  );
}
