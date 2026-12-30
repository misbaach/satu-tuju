import type { CSSProperties, ReactNode } from "react";
import {
  ChatIcon,
  LinkIcon,
  MapPinIcon,
  PhotoIcon,
  SendIcon,
  SparkleIcon,
  UsersIcon,
} from "@/components/ui/icons";
import {
  ChartIcon,
  ClockIcon,
  GiftIcon,
  HeartIcon,
  MusicIcon,
} from "./landing-icons";
import { LP_BADGE, LP_EYEBROW, LP_LEAD, LP_TITLE } from "./landing-styles";

const delay = (seconds: number) => ({ "--d": `${seconds}s` }) as CSSProperties;

interface Feature {
  readonly icon: ReactNode;
  readonly title: string;
  readonly body: string;
  /** Packages it belongs to; none: every package. */
  readonly badge?: string;
}

/** Every line is something the product does today (see packages.feature_keys). */
function features(photoRange: string): readonly Feature[] {
  return [
    {
      icon: <UsersIcon />,
      title: "Nama tamu di undangan",
      body: "Setiap tamu membuka undangan yang langsung menyapa namanya, dari sampul sampai halaman terakhir.",
    },
    {
      icon: <LinkIcon />,
      title: "Link personal per tamu",
      body: "Satu link untuk setiap tamu. Konfirmasi hadir dan ucapannya tercatat atas nama tamu itu.",
      badge: "Medium & Pro",
    },
    {
      icon: <ChatIcon />,
      title: "RSVP & ucapan",
      body: "Tamu mengonfirmasi kehadiran dan menulis doa. Semuanya masuk ke akunmu.",
    },
    {
      icon: <ClockIcon />,
      title: "Hitung mundur",
      body: "Sisa hari, jam, dan menit menuju acara tampil di undangan.",
    },
    {
      icon: <MapPinIcon />,
      title: "Peta & kalender",
      body: "Sekali ketuk ke Google Maps, dan jadwal akad serta resepsi tersimpan di kalender HP tamu.",
    },
    {
      icon: <PhotoIcon />,
      title: "Galeri foto",
      body: `Foto prewedding tampil rapi dan bisa diperbesar, ${photoRange} sesuai paket.`,
    },
    {
      icon: <GiftIcon />,
      title: "Amplop digital",
      body: "Nomor rekening atau e-wallet dengan tombol salin, plus alamat kirim kado.",
    },
    {
      icon: <MusicIcon />,
      title: "Musik latar",
      body: "Lagu pilihanmu mulai diputar saat tamu membuka undangan.",
    },
    {
      icon: <SparkleIcon />,
      title: "Full Motion",
      body: "Bagian muncul bergantian saat digulir, ornamen bergerak halus. Tetap ringan tanpa video.",
      badge: "Varian Full Motion",
    },
    {
      icon: <SendIcon />,
      title: "Dikirim tim lewat WhatsApp",
      body: "Tim kami mengirim link personal ke setiap tamu sesuai kuota paket.",
      badge: "Medium & Pro",
    },
    {
      icon: <ChartIcon />,
      title: "Pantau kehadiran",
      body: "Lihat siapa yang sudah membuka, hadir, atau berhalangan, beserta jumlah orangnya.",
      badge: "Medium & Pro",
    },
    {
      icon: <HeartIcon />,
      title: "Cerita cinta & video",
      body: "Kisah perjalanan kalian dan galeri video YouTube.",
      badge: "Medium & Pro",
    },
  ];
}

export function LandingFeatures({
  photoRange,
}: {
  /** "10–20 foto", from the packages. */
  readonly photoRange: string;
}) {
  return (
    <section
      id="fitur"
      aria-labelledby="fitur-heading"
      className="page-shell space-y-12 py-20 sm:py-28"
    >
      <div data-reveal className="mx-auto max-w-2xl space-y-4 text-center">
        <p className={LP_EYEBROW}>Fitur</p>
        <h2 id="fitur-heading" className={LP_TITLE}>
          Semua yang tamu butuhkan, dalam satu link
        </h2>
        <p className={LP_LEAD}>
          Tidak perlu cetak, tidak perlu antar. Tamu cukup membuka link dari
          WhatsApp.
        </p>
      </div>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {features(photoRange).map((feature, index) => (
          <li
            key={feature.title}
            data-reveal
            style={delay((index % 4) * 0.08)}
            className="lp-card lp-card-hover flex flex-col gap-3 p-5"
          >
            <span className="lp-icon flex size-11 items-center justify-center rounded-2xl bg-accent-soft text-accent">
              {feature.icon}
            </span>
            <h3 className="flex flex-wrap items-center gap-2 font-semibold text-ink">
              {feature.title}
              {feature.badge ? (
                <span className={LP_BADGE}>{feature.badge}</span>
              ) : null}
            </h3>
            <p className="text-sm leading-relaxed text-ink-soft">
              {feature.body}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
