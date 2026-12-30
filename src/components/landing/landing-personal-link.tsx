import type { CSSProperties } from "react";
import type { ThemePreview } from "@/application/catalog/theme-catalog-service";
import { CoverPreview } from "@/components/catalog/cover-preview";
import {
  CheckIcon,
  EyeIcon,
  LockIcon,
  SendIcon,
  UsersIcon,
} from "@/components/ui/icons";
import { PUBLIC_ASSET_BASE_URL } from "@/composition/assets";
import {
  PREVIEW_GUEST_NAME_PARAM,
  PREVIEW_MOTION_PARAM,
  themePreviewPath,
} from "@/config/routes";

const delay = (seconds: number) => ({ "--d": `${seconds}s` }) as CSSProperties;

const GUEST_NAMES = [
  "Bapak Hendra",
  "Ibu Sari",
  "Mas Dimas & Partner",
  "Keluarga Besar Wijaya",
  "Teman SMA Angkatan 2015",
  "Kak Nadia",
  "Pak RT & Keluarga",
  "Rekan Kantor",
] as const;

const POINTS = [
  {
    icon: <UsersIcon />,
    title: "Nama tamu langsung tampil",
    body: "Begitu link dibuka, nama tamu muncul di sampul. Terasa diundang secara pribadi.",
  },
  {
    icon: <CheckIcon />,
    title: "RSVP & ucapan atas nama tamu",
    body: "Konfirmasi hadir dan ucapan tercatat atas nama tamu yang menerima link.",
  },
  {
    icon: <LockIcon />,
    title: "Daftar tamu tetap privat",
    body: "Daftar tamu tidak tampil di halaman undangan. Hanya kamu dan tim yang bisa melihatnya.",
  },
  {
    icon: <SendIcon />,
    title: "Dikirim tim lewat WhatsApp",
    body: "Di paket Medium & Pro, tim mengirim link personal ke setiap tamu sesuai kuota paket.",
  },
] as const;

/** Two covers greeting different guests: one invitation, a name per link. */
function TwoPhones({ hero }: { readonly hero: ThemePreview }) {
  const cover = hero.blocks.find((block) => block.type === "cover");
  if (!cover) return null;
  const phone = (guestName: string) => (
    <CoverPreview
      theme={hero.theme}
      cover={cover}
      variant="card"
      frame="phone"
      context={{ assetBaseUrl: PUBLIC_ASSET_BASE_URL, guestName }}
    />
  );
  return (
    <div
      aria-hidden="true"
      inert
      className="relative flex w-fit items-end justify-center max-sm:-my-8 max-sm:scale-[0.84]"
    >
      <div className="lp-float -rotate-6 [animation-duration:7s]">
        {phone("Bapak Hendra")}
      </div>
      <div className="lp-float -ml-12 mb-10 rotate-6 [animation-delay:-3s] [animation-duration:8s]">
        {phone("Ibu Sari")}
      </div>
    </div>
  );
}

/** "Coba sendiri": opens the theme preview greeting the name typed here. */
function TryForm({ themeCode }: { readonly themeCode: string }) {
  return (
    <form
      action={themePreviewPath(themeCode)}
      method="get"
      className="space-y-3 rounded-3xl border border-paper/15 bg-paper/[0.07] p-5 sm:p-6"
    >
      <input type="hidden" name={PREVIEW_MOTION_PARAM} value="full" />
      <label htmlFor="coba-nama" className="block font-semibold text-paper">
        Coba sendiri dengan nama tamumu
      </label>
      <div className="flex flex-col gap-3 sm:flex-row">
        <input
          id="coba-nama"
          name={PREVIEW_GUEST_NAME_PARAM}
          required
          maxLength={60}
          autoComplete="off"
          placeholder="Contoh: Bapak Hendra"
          className="min-h-12 flex-1 rounded-full border border-paper/25 bg-paper px-5 text-ink placeholder:text-ink-soft/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-soft"
        />
        <button
          type="submit"
          className="lp-button inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-brand px-6 font-semibold text-ink hover:bg-brand-soft"
        >
          <EyeIcon />
          Lihat undangannya
        </button>
      </div>
      <p className="text-xs text-paper/70">
        Contoh undangan akan terbuka dengan nama yang kamu tulis.
      </p>
    </form>
  );
}

function NameMarquee() {
  const names = [...GUEST_NAMES, ...GUEST_NAMES];
  return (
    <div aria-hidden="true" className="lp-marquee overflow-hidden">
      <ul className="flex gap-3">
        {names.map((name, index) => (
          <li
            // biome-ignore lint/suspicious/noArrayIndexKey: the list repeats on purpose
            key={index}
            className="shrink-0 rounded-full border border-paper/20 bg-paper/[0.06] px-4 py-2 text-sm text-paper/85"
          >
            Kepada Yth. <span className="font-semibold text-paper">{name}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function LandingPersonalLink({
  hero,
}: {
  readonly hero: ThemePreview | null;
}) {
  return (
    <section
      id="link-personal"
      aria-labelledby="link-personal-heading"
      className="lp-dark relative overflow-hidden bg-linear-to-br from-ink to-brand-ink py-20 text-paper sm:py-28"
    >
      <div
        aria-hidden="true"
        className="lp-blob pointer-events-none absolute -right-40 -bottom-40 size-[36rem] rounded-full bg-brand-strong/25 blur-3xl"
      />
      <div className="page-shell relative grid grid-cols-1 items-center gap-14 lg:grid-cols-[1.1fr_1fr]">
        <div className="space-y-8">
          <div data-reveal className="space-y-4">
            <p className="text-xs font-semibold tracking-[0.25em] text-brand-soft uppercase">
              Link personal
            </p>
            <h2
              id="link-personal-heading"
              className="font-display text-3xl leading-tight text-balance sm:text-4xl lg:text-[44px]"
            >
              Satu undangan, satu link,{" "}
              <em className="text-brand-soft">satu nama.</em>
            </h2>
            <p className="text-paper/80 text-pretty sm:text-lg">
              Setiap tamu menerima link yang menyapa namanya. Basic: kamu
              menulis nama tamu dan mengirim sendiri. Medium & Pro: tim yang
              mengelola daftar tamu dan mengirimkannya.
            </p>
          </div>
          <ul className="grid gap-4 sm:grid-cols-2">
            {POINTS.map((point, index) => (
              <li
                key={point.title}
                data-reveal
                style={delay(index * 0.08)}
                className="flex gap-3"
              >
                <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-brand-soft text-ink">
                  {point.icon}
                </span>
                <span className="space-y-1">
                  <span className="block font-semibold text-paper">
                    {point.title}
                  </span>
                  <span className="block text-sm text-paper/75">
                    {point.body}
                  </span>
                </span>
              </li>
            ))}
          </ul>
          {hero ? (
            <div data-reveal>
              <TryForm themeCode={hero.code} />
            </div>
          ) : null}
        </div>
        {hero ? (
          <div data-reveal="zoom" className="justify-self-center">
            <TwoPhones hero={hero} />
          </div>
        ) : null}
      </div>
      <div className="relative mt-16">
        <NameMarquee />
      </div>
    </section>
  );
}
