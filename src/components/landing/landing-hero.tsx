import Link from "next/link";
import type { CSSProperties } from "react";
import type { ThemePreview } from "@/application/catalog/theme-catalog-service";
import { CoverPreview } from "@/components/catalog/cover-preview";
import { ChatIcon, CheckIcon, WhatsAppIcon } from "@/components/ui/icons";
import { PUBLIC_ASSET_BASE_URL } from "@/composition/assets";
import { ROUTES, themePreviewPath } from "@/config/routes";
import { LP_PRIMARY, LP_SECONDARY } from "./landing-styles";

export const SAMPLE_GUEST_NAME = "Bapak Hendra";

const delay = (seconds: number) => ({ "--d": `${seconds}s` }) as CSSProperties;

/** Decorative notifications beside the phone: what the couple sees after sending. */
function FloatingNotes() {
  return (
    <div aria-hidden="true">
      <div
        className="lp-chip absolute top-24 -left-4 flex items-center gap-2.5 rounded-2xl border border-line bg-surface/95 px-3.5 py-2.5 shadow-[0_16px_32px_-18px_rgb(125_35_64/0.5)] sm:-left-16"
        style={delay(1.1)}
      >
        <span className="flex size-8 items-center justify-center rounded-full bg-status-ok-soft text-success">
          <CheckIcon />
        </span>
        <span className="text-left text-xs leading-tight">
          <span className="block font-semibold text-ink">
            {SAMPLE_GUEST_NAME} hadir
          </span>
          <span className="text-ink-soft">2 orang · RSVP masuk</span>
        </span>
      </div>
      <div
        className="lp-chip absolute -right-3 bottom-28 flex items-center gap-2.5 rounded-2xl border border-line bg-surface/95 px-3.5 py-2.5 shadow-[0_16px_32px_-18px_rgb(125_35_64/0.5)] sm:-right-14"
        style={delay(1.6)}
      >
        <span className="flex size-8 items-center justify-center rounded-full bg-brand-soft text-ink">
          <ChatIcon />
        </span>
        <span className="text-left text-xs leading-tight">
          <span className="block font-semibold text-ink">Ucapan baru</span>
          <span className="text-ink-soft">"Selamat menempuh hidup baru!"</span>
        </span>
      </div>
    </div>
  );
}

export function LandingHero({
  hero,
  lowestPriceText,
  consultationUrl,
}: {
  readonly hero: ThemePreview | null;
  readonly lowestPriceText: string | null;
  readonly consultationUrl: string | null;
}) {
  const cover = hero?.blocks.find((block) => block.type === "cover");
  const points = [
    lowestPriceText ? `Mulai ${lowestPriceText}` : null,
    "Nama tamu di setiap link",
    "Disusun oleh tim kami",
    "RSVP & ucapan tamu",
    "Musik, galeri & peta lokasi",
  ].filter((point): point is string => point !== null);

  return (
    <section className="relative overflow-hidden">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="lp-blob absolute -top-40 -right-32 size-[34rem] rounded-full bg-brand-soft/50 blur-3xl" />
        <div
          className="lp-blob absolute -bottom-48 -left-40 size-[30rem] rounded-full bg-accent-soft blur-3xl"
          style={delay(-6)}
        />
      </div>
      <div className="page-shell relative grid items-center gap-14 py-14 sm:py-20 lg:grid-cols-[1.1fr_0.9fr] lg:gap-10 lg:py-24">
        <div className="max-w-2xl space-y-7">
          <p
            className="lp-rise inline-flex rounded-full border border-brand-soft bg-surface/70 px-4 py-1.5 text-xs font-semibold tracking-[0.18em] text-brand-ink uppercase"
            style={delay(0)}
          >
            Undangan digital · Dikirim lewat WhatsApp
          </p>
          <h1
            className="lp-rise font-display text-[40px] leading-[1.08] text-ink text-balance sm:text-[56px] lg:text-[64px]"
            style={delay(0.1)}
          >
            Undangan digital yang dibuka dengan{" "}
            <em className="lp-shine not-italic sm:italic">nama tamunya.</em>
          </h1>
          <p
            className="lp-rise max-w-xl text-lg text-ink-soft text-pretty"
            style={delay(0.25)}
          >
            Pilih tema, kirim data lewat WhatsApp, dan tim kami yang menyusun
            undanganmu. Setiap tamu membuka link yang langsung menyapa namanya,
            lalu konfirmasi hadir dan ucapan masuk ke akunmu.
          </p>
          <div
            className="lp-rise flex flex-wrap items-center gap-3"
            style={delay(0.4)}
          >
            <Link href={ROUTES.gallery} className={LP_PRIMARY}>
              Lihat contoh undangan
            </Link>
            {consultationUrl ? (
              <a
                href={consultationUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={LP_SECONDARY}
              >
                <WhatsAppIcon />
                Konsultasi gratis
                <span className="sr-only"> lewat WhatsApp (tab baru)</span>
              </a>
            ) : (
              <Link href={ROUTES.packages} className={LP_SECONDARY}>
                Lihat paket
              </Link>
            )}
          </div>
          <ul
            className="lp-rise flex flex-wrap gap-x-5 gap-y-2 text-sm text-ink"
            style={delay(0.55)}
          >
            {points.map((point) => (
              <li key={point} className="inline-flex items-center gap-1.5">
                <span className="text-brand-strong">
                  <CheckIcon />
                </span>
                {point}
              </li>
            ))}
          </ul>
        </div>

        {hero && cover ? (
          <figure className="lp-rise relative mx-auto" style={delay(0.3)}>
            <div className="lp-float relative">
              <CoverPreview
                theme={hero.theme}
                cover={cover}
                frame="phone"
                context={{
                  assetBaseUrl: PUBLIC_ASSET_BASE_URL,
                  guestName: SAMPLE_GUEST_NAME,
                }}
              />
              <FloatingNotes />
            </div>
            <figcaption className="mt-6 flex flex-col items-center gap-3 text-sm text-ink-soft">
              <span>Tema {hero.name}, seperti yang dilihat tamu</span>
              <span className="flex flex-wrap justify-center gap-2">
                <Link
                  href={themePreviewPath(hero.code)}
                  className="inline-flex min-h-11 items-center rounded-full border border-line bg-surface px-4 font-medium text-ink transition-colors hover:border-brand-soft"
                >
                  Buka Standard
                </Link>
                <Link
                  href={themePreviewPath(hero.code, { fullMotion: true })}
                  className="inline-flex min-h-11 items-center rounded-full bg-ink px-4 font-medium text-paper transition-colors hover:bg-brand-ink"
                >
                  Buka Full Motion
                </Link>
              </span>
            </figcaption>
          </figure>
        ) : null}
      </div>
    </section>
  );
}
