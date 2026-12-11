import Link from "next/link";
import { CoverPreview } from "@/components/catalog/cover-preview";
import { packagePriceText } from "@/components/catalog/package-features";
import { ThemeCard } from "@/components/catalog/theme-card";
import { FaqSection } from "@/components/site/faq-section";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { TrustSection } from "@/components/site/trust-section";
import { formatRupiah } from "@/components/ui/format";
import { PUBLIC_ASSET_BASE_URL } from "@/composition/assets";
import { getConsultationChatUrl, listHomeCatalog } from "@/composition/catalog";
import { ROUTES } from "@/config/routes";
import { groupPackagesByTier } from "@/domain/catalog/package-catalog";

const FEATURED_THEME_COUNT = 3;
const PACKAGE_HIGHLIGHT_COUNT = 3;
const SAMPLE_GUEST_NAME = "Bapak Hendra";

const STEPS = [
  {
    title: "Pilih tema & paket",
    body: "Buka contoh undangan, coba dengan nama tamumu sendiri, lalu pesan online atau konsultasi dulu dengan admin.",
  },
  {
    title: "Bayar & kirim data",
    body: "Transfer, unggah bukti, lalu kirim data mempelai dan acara ke admin lewat WhatsApp. Kamu tidak perlu mengisi formulir.",
  },
  {
    title: "Tim susun, undangan tayang",
    body: "Tim menyusun tampilannya. Basic: kamu menulis nama tamu dan mengirimnya sendiri. Medium & Pro: tim mengirim link personal berisi nama setiap tamu.",
  },
] as const;

const PRIMARY_LINK =
  "inline-flex min-h-11 items-center justify-center rounded-lg nb-press border-2 border-ink bg-brand px-6 font-semibold text-ink";
const SECTION_TITLE = "font-display text-2xl text-ink sm:text-3xl";

export default async function HomePage() {
  const { themes, offers, hero } = await listHomeCatalog();
  const featured = themes.slice(0, FEATURED_THEME_COUNT);
  const heroCover = hero?.blocks.find((block) => block.type === "cover");
  const consultationUrl = getConsultationChatUrl();

  return (
    <>
      <SiteHeader />
      <main className="page-shell space-y-20 py-12 sm:space-y-24 sm:py-16">
        <section className="grid items-center gap-12 md:grid-cols-[1fr_auto]">
          <div className="max-w-xl space-y-6">
            <h1 className="font-display text-[32px] leading-tight text-ink sm:text-[44px]">
              Undangan digital yang dibuka dengan{" "}
              <mark className="rounded-md bg-brand px-1.5 text-ink box-decoration-clone">
                nama tamunya.
              </mark>
            </h1>
            <p className="text-lg text-ink-soft">
              Pilih tema, tim kami yang menyusun. Paket Basic memakai satu link
              umum; Medium dan Pro memberi setiap tamu link personal yang
              langsung terbuka dengan namanya.
            </p>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
              <Link href={ROUTES.gallery} className={PRIMARY_LINK}>
                Lihat contoh undangan
              </Link>
              <Link
                href={ROUTES.packages}
                className="inline-flex min-h-11 items-center font-medium text-ink underline underline-offset-4"
              >
                Lihat paket & pesan
              </Link>
            </div>
          </div>
          {hero && heroCover ? (
            <figure className="space-y-3">
              <CoverPreview
                theme={hero.theme}
                cover={heroCover}
                context={{
                  assetBaseUrl: PUBLIC_ASSET_BASE_URL,
                  guestName: SAMPLE_GUEST_NAME,
                }}
              />
              <figcaption className="text-center text-sm text-ink-soft">
                Tema {hero.name}, seperti yang dilihat tamu
              </figcaption>
            </figure>
          ) : null}
        </section>

        <TrustSection />

        <section aria-labelledby="cara-kerja" className="space-y-8">
          <h2 id="cara-kerja" className={SECTION_TITLE}>
            Cara kerja
          </h2>
          <ol className="grid gap-8 md:grid-cols-3">
            {STEPS.map((step, index) => (
              <li key={step.title} className="nb-card space-y-2 p-5">
                <p className="inline-flex size-8 items-center justify-center rounded-full border-2 border-ink bg-brand text-sm font-bold text-ink">
                  {index + 1}
                </p>
                <h3 className="font-semibold text-ink">{step.title}</h3>
                <p className="text-ink-soft">{step.body}</p>
              </li>
            ))}
          </ol>
        </section>

        {featured.length > 0 ? (
          <section aria-labelledby="tema" className="space-y-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <h2 id="tema" className={SECTION_TITLE}>
                Tema pilihan
              </h2>
              <Link
                href={ROUTES.gallery}
                className="inline-flex min-h-11 items-center text-ink underline underline-offset-4"
              >
                Semua contoh
              </Link>
            </div>
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {featured.map((theme) => (
                <ThemeCard key={theme.code} theme={theme} />
              ))}
            </ul>
          </section>
        ) : null}

        {offers.length > 0 ? (
          <section aria-labelledby="paket" className="space-y-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <h2 id="paket" className={SECTION_TITLE}>
                Paket
              </h2>
              <Link
                href={ROUTES.packages}
                className="inline-flex min-h-11 items-center text-ink underline underline-offset-4"
              >
                Bandingkan paket
              </Link>
            </div>
            <ul className="grid gap-4 md:grid-cols-3">
              {groupPackagesByTier(offers).map((group) => (
                <li key={group.key} className="space-y-3 nb-card p-6">
                  <h3 className="font-semibold text-ink">{group.title}</h3>
                  <p className="text-2xl font-semibold text-accent">
                    {group.packages.length === 1 && group.packages[0]
                      ? packagePriceText(group.packages[0])
                      : `Mulai ${formatRupiah(group.lowestPriceIdr)}`}
                  </p>
                  <ul className="space-y-1 text-sm text-ink-soft">
                    {group.features
                      .slice(0, PACKAGE_HIGHLIGHT_COUNT)
                      .map((label) => (
                        <li key={label}>{label}</li>
                      ))}
                  </ul>
                  <Link
                    href={ROUTES.packages}
                    className="inline-flex min-h-11 items-center text-sm font-medium text-ink underline underline-offset-4"
                  >
                    Lihat detail paket
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <FaqSection />

        {consultationUrl ? (
          <section className="space-y-6 border-t border-line pt-16 text-center">
            <h2 className={SECTION_TITLE}>Masih ragu memilih?</h2>
            <p className="mx-auto max-w-md text-ink-soft">
              Ceritakan rencana acaramu, admin bantu memilih tema dan paket yang
              pas.
            </p>
            <a
              href={consultationUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={PRIMARY_LINK}
            >
              Konsultasi via WhatsApp
            </a>
          </section>
        ) : null}
      </main>
      <SiteFooter helpUrl={consultationUrl} />
    </>
  );
}
