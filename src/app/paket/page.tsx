import type { Metadata } from "next";
import Link from "next/link";
import {
  PackageAddonsNote,
  PackageTierCard,
} from "@/components/catalog/package-tier-card";
import { FaqSection } from "@/components/site/faq-section";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { TrustSection } from "@/components/site/trust-section";
import { BUTTON_CLASSES } from "@/components/ui/button-styles";
import {
  getConsultationChatUrl,
  getOrderPackageChatUrl,
  listPackageOffers,
} from "@/composition/catalog";
import {
  customerNewOrderPath,
  ROUTES,
  themePreviewPath,
} from "@/config/routes";
import { groupPackagesByTier } from "@/domain/catalog/package-catalog";

export const metadata: Metadata = {
  title: "Bandingkan Paket",
  description:
    "Bandingkan paket Basic, Medium, dan Pro undangan digital Satu Tuju, lalu pesan online atau konsultasi dengan admin.",
};

/** A theme with ornaments, so the Full Motion difference is easy to see. */
const MOTION_SHOWCASE_THEME = "safir";

/** Basic Standard vs Full Motion: the same theme, opened in both versions. */
function MotionCompare() {
  return (
    <section className="flex flex-wrap items-center justify-between gap-4 nb-card p-5 sm:p-6">
      <div className="max-w-xl space-y-1">
        <h2 className="text-lg font-semibold text-ink">
          Standard Motion atau Full Motion?
        </h2>
        <p className="text-sm text-ink-soft">
          Fitur dan isinya sama. Full Motion menambahkan animasi: bagian muncul
          bergantian saat di-scroll, ornamen bergoyang, dan layar pembuka
          terangkat seperti tirai. Tetap ringan karena tanpa video.
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Link
          href={themePreviewPath(MOTION_SHOWCASE_THEME)}
          className={BUTTON_CLASSES.secondary}
        >
          Lihat Standard
        </Link>
        <Link
          href={themePreviewPath(MOTION_SHOWCASE_THEME, { fullMotion: true })}
          className={BUTTON_CLASSES.primary}
        >
          Lihat Full Motion
        </Link>
      </div>
    </section>
  );
}

export default async function PackagesPage() {
  const [offers, helpUrl] = await Promise.all([
    listPackageOffers(),
    getConsultationChatUrl(),
  ]);
  const groups = groupPackagesByTier(offers);
  // The most complete tier: the one with the highest starting price.
  const featuredKey = groups.toSorted(
    (a, b) => b.lowestPriceIdr - a.lowestPriceIdr,
  )[0]?.key;

  return (
    <>
      <SiteHeader />
      <main className="page-shell space-y-10 py-12 sm:py-16">
        <div className="space-y-3">
          <h1 className="font-display text-[32px] leading-tight text-ink sm:text-[44px]">
            Bandingkan Paket
          </h1>
          <p className="max-w-xl text-ink-soft">
            Paket Basic bisa dipesan langsung lewat akun. Medium dan Pro dipesan
            lewat konsultasi WhatsApp. Setelah pembayaran diverifikasi, kirim
            data undangan ke admin; tim kami yang mengisi dan menyusunnya.
          </p>
        </div>

        {offers.length === 0 ? (
          <section className="nb-card space-y-2 p-6 text-center">
            <h2 className="text-lg font-semibold text-ink">
              Paket belum tersedia
            </h2>
            <p className="text-sm text-ink-soft">
              Hubungi admin atau kembali lagi nanti untuk melihat pilihan paket.
            </p>
            <Link href={ROUTES.home} className={BUTTON_CLASSES.secondary}>
              Kembali ke beranda
            </Link>
          </section>
        ) : (
          <ul className="grid gap-5 md:grid-cols-3 md:gap-4">
            {groups.map((group) => (
              <PackageTierCard
                key={group.key}
                group={group}
                featured={group.key === featuredKey}
                orderHref={customerNewOrderPath}
                consultUrl={getOrderPackageChatUrl(group.title)}
              />
            ))}
          </ul>
        )}

        <MotionCompare />

        <TrustSection />

        <FaqSection />

        <PackageAddonsNote />
      </main>
      <SiteFooter helpUrl={helpUrl} />
    </>
  );
}
