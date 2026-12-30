import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { firstSearchParam } from "@/app/_shared/search-params";
import type { PackageOffer } from "@/application/catalog/catalog-repository";
import {
  normalizePreviewGuestName,
  PREVIEW_GUEST_NAME_PLACEHOLDER,
  type ThemePreview as ThemePreviewData,
} from "@/application/catalog/theme-catalog-service";
import { FeatureBadges } from "@/components/catalog/feature-badges";
import { InvitationView } from "@/components/invitation/invitation-view";
import { BUTTON_CLASSES } from "@/components/ui/button-styles";
import { ArrowLeftIcon, ChatIcon } from "@/components/ui/icons";
import { PUBLIC_ASSET_BASE_URL } from "@/composition/assets";
import {
  getOrderPackageChatUrl,
  getThemePreview,
  listPackageOffers,
} from "@/composition/catalog";
import {
  customerNewOrderPath,
  PREVIEW_GUEST_NAME_PARAM,
  PREVIEW_MOTION_PARAM,
  ROUTES,
  themePreviewPath,
} from "@/config/routes";
import { GuestNameForm } from "./guest-name-form";
import { TryNameSheet } from "./try-name-sheet";

export const metadata: Metadata = { title: "Pratinjau Tema" };

/** Blocking render (see src/app/u/[slug]/page.tsx): the data is fast, a streamed fallback is not. */
export const instant = false;

export default function ThemePreviewPage(props: PageProps<"/contoh/[code]">) {
  return <ThemePreview {...props} />;
}

interface OrderLinks {
  readonly packageName: string | null;
  readonly orderHref: string;
  readonly prefetch: false | null;
  readonly chatUrl: string | null;
}

/**
 * Phones: the invitation full screen, as guests see it, with a one-row bar on top (back,
 * theme, Standard/Full Motion) and one at the bottom (try a name, order, WhatsApp).
 * Desktop: the invitation in a phone frame next to a panel with the same choices.
 */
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
  const fullMotion = firstSearchParam(query[PREVIEW_MOTION_PARAM]) === "full";
  const typedName =
    guestName === PREVIEW_GUEST_NAME_PLACEHOLDER ? "" : guestName;
  // Ordering online starts from the cheapest fitting package (with Full Motion when that
  // version is shown); WhatsApp keeps the theme context.
  const orderPackage =
    (fullMotion ? cheapestFullMotion(offers) : undefined) ??
    preview.minimumPackage ??
    offers[0];
  const order: OrderLinks = {
    packageName: orderPackage?.name ?? null,
    // Ordering needs an account: for visitors a prefetch only follows redirects to /masuk.
    prefetch: orderPackage ? false : null,
    orderHref: orderPackage
      ? customerNewOrderPath(orderPackage.code)
      : ROUTES.packages,
    chatUrl: orderPackage
      ? getOrderPackageChatUrl(orderPackage.name, preview.name)
      : null,
  };

  return (
    // Phones: the opening screen starts below the top bar and above the bottom bar.
    <div className="pb-24 max-lg:[&_[data-part=opening]]:pt-16 max-lg:[&_[data-part=opening]]:pb-20 lg:min-h-dvh lg:bg-paper lg:pb-0">
      <TopBar preview={preview} fullMotion={fullMotion} guestName={typedName} />

      <div className="lg:mx-auto lg:grid lg:max-w-6xl lg:grid-cols-[minmax(0,25rem)_minmax(0,1fr)] lg:items-start lg:gap-12 lg:px-8 lg:py-8">
        <SidePanel
          preview={preview}
          fullMotion={fullMotion}
          typedName={typedName}
          order={order}
        />

        <div className="lg:flex lg:justify-center">
          {/*
           * Desktop phone frame. The transform makes it the box that fixed parts of the
           * invitation (opening screen, music button, menu) are placed in; the inner box
           * scrolls, and stays still while the opening screen is up.
           */}
          <div className="lg:relative lg:h-[min(52rem,calc(100dvh-4rem))] lg:w-[24.5rem] lg:transform-[translateZ(0)] lg:overflow-hidden lg:rounded-[2.75rem] lg:border-[0.75rem] lg:border-ink lg:bg-ink lg:shadow-[10px_10px_0_0_var(--color-brand)]">
            <div className="lg:h-full lg:overflow-y-auto lg:overscroll-contain lg:rounded-[2rem] lg:[--inv-cover-height:min(50.5rem,calc(100dvh-5.5rem))] lg:has-[[data-part=opening]]:overflow-hidden">
              <InvitationView
                // A new key replays the opening screen when switching versions or trying a
                // name, so the guest's name shows on it (some themes greet only there).
                key={`${fullMotion ? "full" : "standard"}:${guestName}`}
                theme={{
                  ...preview.theme,
                  motion: fullMotion ? "full" : "standard",
                }}
                blocks={preview.blocks}
                context={{ assetBaseUrl: PUBLIC_ASSET_BASE_URL, guestName }}
              />
            </div>
          </div>
        </div>
      </div>

      <BottomBar
        preview={preview}
        fullMotion={fullMotion}
        typedName={typedName}
        order={order}
      />
    </div>
  );
}

function cheapestFullMotion(
  offers: readonly PackageOffer[],
): PackageOffer | undefined {
  return offers
    .filter((offer) => offer.includesFullMotion && offer.selfCheckout)
    .toSorted((a, b) => a.priceIdr - b.priceIdr)[0];
}

/** Phones: back, the theme's name and the Standard/Full Motion switch in one row. */
function TopBar({
  preview,
  fullMotion,
  guestName,
}: {
  readonly preview: ThemePreviewData;
  readonly fullMotion: boolean;
  readonly guestName: string;
}) {
  return (
    <header className="sticky top-0 z-10 flex items-center gap-2 border-b-2 border-ink bg-surface px-2 py-1.5 lg:hidden">
      <Link
        href={ROUTES.gallery}
        aria-label="Semua tema"
        className="inline-flex size-11 shrink-0 items-center justify-center rounded-full text-ink hover:bg-muted"
      >
        <ArrowLeftIcon />
      </Link>
      <h1 className="min-w-0 flex-1 truncate font-display text-lg text-ink">
        {preview.name}
      </h1>
      <MotionSwitch
        themeCode={preview.code}
        fullMotion={fullMotion}
        guestName={guestName}
        compact
      />
    </header>
  );
}

/** Desktop: what the theme is, the motion choice, a name to try, and how to order. */
function SidePanel({
  preview,
  fullMotion,
  typedName,
  order,
}: {
  readonly preview: ThemePreviewData;
  readonly fullMotion: boolean;
  readonly typedName: string;
  readonly order: OrderLinks;
}) {
  return (
    <aside
      aria-label="Tentang tema"
      className="hidden lg:sticky lg:top-8 lg:block lg:space-y-6"
    >
      <Link
        href={ROUTES.gallery}
        className="inline-flex min-h-11 items-center gap-2 text-sm text-ink underline underline-offset-4"
      >
        <ArrowLeftIcon />
        Semua tema
      </Link>
      <div className="space-y-3">
        <h1 className="font-display text-[44px] leading-tight text-ink">
          {preview.name}
        </h1>
        <FeatureBadges
          features={preview.features}
          minimumPackage={preview.minimumPackage}
        />
        <p className="text-ink-soft">
          Undangan di samping persis seperti yang dibuka tamu di HP. Tekan Buka
          Undangan, lalu gulir untuk melihat semua bagiannya. Nama, foto, dan
          acara nanti diganti dengan milikmu.
        </p>
      </div>

      <section className="space-y-2">
        <h2 className="text-sm font-semibold text-ink">Versi tampilan</h2>
        <MotionSwitch
          themeCode={preview.code}
          fullMotion={fullMotion}
          guestName={typedName}
        />
      </section>

      <section className="space-y-2">
        <h2 className="text-sm font-semibold text-ink">Coba nama tamu</h2>
        <GuestNameForm
          themeCode={preview.code}
          currentName={typedName}
          fullMotion={fullMotion}
        />
      </section>

      <OrderActions order={order} />
    </aside>
  );
}

function OrderActions({ order }: { readonly order: OrderLinks }) {
  return (
    <div className="space-y-2 border-t-2 border-ink pt-5">
      <Link
        href={order.orderHref}
        prefetch={order.prefetch}
        className={`${BUTTON_CLASSES.primary} w-full`}
      >
        {order.packageName ? `Pesan paket ${order.packageName}` : "Lihat paket"}
      </Link>
      {order.chatUrl ? (
        <a
          href={order.chatUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={`${BUTTON_CLASSES.quiet} w-full justify-center`}
        >
          <ChatIcon />
          Tanya admin dulu
          <span className="sr-only"> (WhatsApp, tab baru)</span>
        </a>
      ) : null}
    </div>
  );
}

/** Phones: one row that covers little of the invitation. */
function BottomBar({
  preview,
  fullMotion,
  typedName,
  order,
}: {
  readonly preview: ThemePreviewData;
  readonly fullMotion: boolean;
  readonly typedName: string;
  readonly order: OrderLinks;
}) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-10 border-t-2 border-ink bg-surface px-3 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden">
      <div className="mx-auto flex max-w-md items-center gap-2">
        <TryNameSheet
          themeCode={preview.code}
          currentName={typedName}
          fullMotion={fullMotion}
        />
        <Link
          href={order.orderHref}
          prefetch={order.prefetch}
          aria-label={
            order.packageName
              ? `Pesan paket ${order.packageName}`
              : "Lihat paket"
          }
          className={`${BUTTON_CLASSES.primary} min-w-0 flex-1 truncate`}
        >
          {order.packageName ? "Pesan paket" : "Lihat paket"}
        </Link>
        {order.chatUrl ? (
          <a
            href={order.chatUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Tanya admin lewat WhatsApp (tab baru)"
            className={`${BUTTON_CLASSES.secondary} size-11 shrink-0 px-0`}
          >
            <ChatIcon />
          </a>
        ) : null}
      </div>
    </div>
  );
}

/** "Standard Motion | Full Motion": the same theme, still or animated. */
function MotionSwitch({
  themeCode,
  fullMotion,
  guestName,
  compact = false,
}: {
  readonly themeCode: string;
  readonly fullMotion: boolean;
  readonly guestName: string;
  /** The phone top bar: short labels, no hints. */
  readonly compact?: boolean;
}) {
  const options = [
    {
      label: "Standard Motion",
      short: "Standard",
      hint: "Tenang, tanpa animasi",
      full: false,
    },
    {
      label: "Full Motion",
      short: "Full Motion",
      hint: "Bagian bergerak saat di-scroll",
      full: true,
    },
  ] as const;
  return (
    <nav aria-label="Versi tampilan" className={compact ? "shrink-0" : ""}>
      <ul
        className={`grid grid-cols-2 gap-1 rounded-xl border-2 border-ink bg-paper p-1 ${compact ? "" : "w-full"}`}
      >
        {options.map((option) => (
          <li key={option.label}>
            <Link
              href={themePreviewPath(themeCode, {
                fullMotion: option.full,
                guestName,
              })}
              scroll={false}
              aria-label={option.label}
              aria-current={option.full === fullMotion ? "page" : undefined}
              className={`flex min-h-11 flex-col items-center justify-center rounded-lg text-center text-ink-soft hover:text-ink aria-[current=page]:bg-brand aria-[current=page]:text-ink aria-[current=page]:shadow-[inset_0_0_0_2px_var(--color-ink)] ${compact ? "px-2.5" : "px-2 py-1"}`}
            >
              <span className="text-sm font-semibold whitespace-nowrap">
                {compact ? option.short : option.label}
              </span>
              {compact ? null : (
                <span className="text-xs leading-tight">{option.hint}</span>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
