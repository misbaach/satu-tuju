import Link from "next/link";
import type { CSSProperties } from "react";
import type { ThemeSummary } from "@/application/catalog/theme-catalog-service";
import { PREVIEW_GUEST_NAME_PLACEHOLDER } from "@/application/catalog/theme-catalog-service";
import { CoverPreview } from "@/components/catalog/cover-preview";
import { formatRupiah } from "@/components/ui/format";
import { ArrowRightIcon, CheckIcon } from "@/components/ui/icons";
import { PUBLIC_ASSET_BASE_URL } from "@/composition/assets";
import { ROUTES, themePreviewPath } from "@/config/routes";
import { LP_ON_DARK } from "./landing-styles";

const delay = (seconds: number) => ({ "--d": `${seconds}s` }) as CSSProperties;

const FEATURE_TEXT = {
  photos: "Galeri foto",
  countdown: "Hitung mundur acara",
  guestResponses: "RSVP & ucapan tamu",
  video: "Video",
} as const satisfies Record<keyof ThemeSummary["features"], string>;

function Phone({ theme }: { readonly theme: ThemeSummary }) {
  if (!theme.cover) return null;
  return (
    <CoverPreview
      theme={theme.theme}
      cover={theme.cover}
      variant="card"
      frame="phone"
      context={{
        assetBaseUrl: PUBLIC_ASSET_BASE_URL,
        guestName: PREVIEW_GUEST_NAME_PLACEHOLDER,
      }}
    />
  );
}

/** The first theme, large: its cover, what it includes and both ways to open it. */
function Spotlight({ theme }: { readonly theme: ThemeSummary }) {
  const features = (
    Object.keys(FEATURE_TEXT) as (keyof typeof FEATURE_TEXT)[]
  ).filter((feature) => theme.features[feature]);
  return (
    <div
      data-reveal="zoom"
      className="grid items-center gap-10 rounded-[2rem] border border-paper/15 bg-paper/[0.06] p-6 sm:p-10 md:grid-cols-[auto_1fr] md:gap-14"
    >
      <div
        aria-hidden="true"
        inert
        className="lp-float mx-auto [animation-duration:8s]"
      >
        <Phone theme={theme} />
      </div>
      <div className="space-y-6">
        <div className="space-y-2">
          <p className="text-xs font-semibold tracking-[0.25em] text-brand-soft uppercase">
            Tema unggulan
          </p>
          <h3 className="font-display text-4xl text-paper sm:text-5xl">
            {theme.name}
          </h3>
          {theme.minimumPackage ? (
            <p className="text-paper/80">
              Mulai{" "}
              <span className="font-semibold text-paper">
                {formatRupiah(theme.minimumPackage.priceIdr)}
              </span>{" "}
              · paket {theme.minimumPackage.name}
            </p>
          ) : null}
        </div>
        <ul className="grid gap-2 text-sm text-paper/90 sm:grid-cols-2">
          {[
            "Amplop bersegel yang dibuka tamu",
            "Animasi Full Motion yang halus",
            ...features.map((feature) => FEATURE_TEXT[feature]),
          ].map((item) => (
            <li key={item} className="flex items-center gap-2">
              <span className="flex size-5 items-center justify-center rounded-full bg-brand-soft text-ink">
                <CheckIcon size={12} />
              </span>
              {item}
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap gap-3">
          <Link
            href={themePreviewPath(theme.code, { fullMotion: true })}
            className="lp-button inline-flex min-h-12 items-center gap-2 rounded-full bg-brand px-6 font-semibold text-ink hover:bg-brand-soft"
          >
            Buka contoh {theme.name}
            <ArrowRightIcon />
          </Link>
          <Link href={themePreviewPath(theme.code)} className={LP_ON_DARK}>
            Versi Standard
          </Link>
        </div>
      </div>
    </div>
  );
}

/** Other themes, once there are more: a grid of covers in phone frames. */
function MoreThemes({ themes }: { readonly themes: readonly ThemeSummary[] }) {
  if (themes.length === 0) return null;
  return (
    <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
      {themes.map((theme, index) => (
        <li key={theme.code} data-reveal style={delay(index * 0.08)}>
          <Link
            href={themePreviewPath(theme.code)}
            className="group flex flex-col items-center gap-4 rounded-3xl border border-paper/15 bg-paper/[0.06] p-5 transition-colors hover:bg-paper/10"
          >
            <span aria-hidden="true" inert>
              <Phone theme={theme} />
            </span>
            <span className="flex w-full items-center justify-between font-semibold text-paper">
              {theme.name}
              <span className="transition-transform group-hover:translate-x-1">
                <ArrowRightIcon />
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function LandingThemes({
  themes,
}: {
  readonly themes: readonly ThemeSummary[];
}) {
  const [first, ...rest] = themes;
  if (!first) return null;
  return (
    <section
      id="tema"
      aria-labelledby="tema-heading"
      className="lp-dark relative overflow-hidden bg-brand-ink py-20 text-paper sm:py-28"
    >
      <div
        aria-hidden="true"
        className="lp-blob pointer-events-none absolute -top-32 left-1/2 size-[40rem] -translate-x-1/2 rounded-full bg-accent/40 blur-3xl"
      />
      <div className="page-shell relative space-y-12">
        <div data-reveal className="mx-auto max-w-2xl space-y-4 text-center">
          <p className="text-xs font-semibold tracking-[0.25em] text-brand-soft uppercase">
            Contoh tema
          </p>
          <h2
            id="tema-heading"
            className="font-display text-3xl leading-tight text-balance sm:text-4xl lg:text-[44px]"
          >
            Lihat dan coba sendiri sebelum memesan
          </h2>
          <p className="text-paper/80 text-pretty">
            Buka contohnya dari HP, tekan tombol Buka Undangan, lalu gulir
            sampai bawah. Nama, foto, musik, dan isinya kami sesuaikan dengan
            acaramu.
          </p>
        </div>
        <Spotlight theme={first} />
        <MoreThemes themes={rest} />
        <p data-reveal className="text-center">
          <Link
            href={ROUTES.gallery}
            className="inline-flex min-h-11 items-center gap-2 font-semibold text-brand-soft underline-offset-4 hover:underline"
          >
            Semua contoh tema
            <ArrowRightIcon />
          </Link>
        </p>
      </div>
    </section>
  );
}
