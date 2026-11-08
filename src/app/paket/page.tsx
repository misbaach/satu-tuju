import type { Metadata } from "next";
import Link from "next/link";
import { packageFeatures } from "@/components/catalog/package-features";
import { FaqSection } from "@/components/site/faq-section";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { TrustSection } from "@/components/site/trust-section";
import { BUTTON_CLASSES } from "@/components/ui/button-styles";
import { formatNumber, formatRupiah } from "@/components/ui/format";
import {
  getConsultationChatUrl,
  getOrderPackageChatUrl,
  listPackageOffers,
} from "@/composition/catalog";
import { customerNewOrderPath, ROUTES } from "@/config/routes";
import { BLAST_ADDON_STEP } from "@/domain/order/blast-quota";

export const metadata: Metadata = {
  title: "Bandingkan Paket",
  description:
    "Bandingkan paket Basic, Assisted, dan Premium undangan digital, lalu pesan online atau konsultasi dengan admin.",
};

export default async function PackagesPage() {
  const [offers, helpUrl] = await Promise.all([
    listPackageOffers(),
    getConsultationChatUrl(),
  ]);
  const featuredCode = [...offers].sort((a, b) => b.priceIdr - a.priceIdr)[0]
    ?.code;

  return (
    <>
      <SiteHeader />
      <main className="page-shell space-y-10 py-12 sm:py-16">
        <div className="space-y-3">
          <h1 className="font-display text-[32px] leading-tight text-ink sm:text-[44px]">
            Bandingkan Paket
          </h1>
          <p className="max-w-xl text-ink-soft">
            Pesan sendiri lewat akun, atau konsultasi dulu dengan admin. Setelah
            pembayaran diverifikasi, kamu mengisi data undangan dan daftar tamu;
            tim kami menyusun tampilannya.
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
          <ul className="grid gap-4 md:grid-cols-3">
            {offers.map((offer) => {
              const chatUrl = getOrderPackageChatUrl(offer.name);
              const featured = offer.code === featuredCode;
              return (
                <li
                  key={offer.code}
                  className={`relative flex flex-col nb-card p-6 ${
                    featured ? "ring-2 ring-gold" : ""
                  }`}
                >
                  {featured ? (
                    <span className="absolute -top-3 left-6 rounded-full border-2 border-ink bg-gold px-3 py-0.5 text-xs font-semibold text-ink">
                      Paling lengkap
                    </span>
                  ) : null}
                  <h2 className="text-xl font-semibold text-ink">
                    {offer.name}
                  </h2>
                  <p className="mt-1 text-2xl font-semibold text-accent">
                    {formatRupiah(offer.priceIdr)}
                  </p>
                  <ul className="my-6 flex-1 space-y-2 text-sm">
                    {packageFeatures(offer).map(({ label, included }) => (
                      <li
                        key={label}
                        className={
                          included ? "text-ink" : "text-ink-soft line-through"
                        }
                      >
                        <span aria-hidden="true">{included ? "✓" : "×"}</span>
                        <span className="sr-only">
                          {included ? "Termasuk: " : "Tidak termasuk: "}
                        </span>
                        {label}
                      </li>
                    ))}
                  </ul>
                  <div className="space-y-2">
                    <Link
                      href={customerNewOrderPath(offer.code)}
                      className={`${
                        featured
                          ? BUTTON_CLASSES.primary
                          : BUTTON_CLASSES.secondary
                      } w-full`}
                    >
                      Pesan paket {offer.name}
                    </Link>
                    {chatUrl ? (
                      <a
                        href={chatUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`${BUTTON_CLASSES.quiet} w-full justify-center`}
                      >
                        Tanya admin dulu
                        <span className="sr-only">
                          {" "}
                          tentang paket {offer.name} (WhatsApp, tab baru)
                        </span>
                      </a>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        <TrustSection />

        <FaqSection />

        <section className="space-y-2 rounded-xl border-2 border-dashed border-ink bg-muted p-6 text-sm text-ink-soft">
          <h2 className="text-base font-semibold text-ink">Layanan tambahan</h2>
          <p>
            <strong>Tambah kuota kirim WhatsApp</strong> — kelipatan{" "}
            {formatNumber(BLAST_ADDON_STEP)} tamu, untuk paket dengan link
            personal per tamu.
          </p>
          <p>
            <strong>Kustomisasi undangan</strong> — tim menyesuaikan tampilan di
            luar template, terutama untuk paket Basic.
          </p>
          <p>
            Layanan tambahan dipesan lewat WhatsApp; harganya dikonfirmasi
            admin.
          </p>
        </section>
      </main>
      <SiteFooter helpUrl={helpUrl} />
    </>
  );
}
