import type { CSSProperties } from "react";
import { LP_EYEBROW, LP_LEAD, LP_TITLE } from "./landing-styles";

const delay = (seconds: number) => ({ "--d": `${seconds}s` }) as CSSProperties;

const STEPS = [
  {
    title: "Pilih tema & paket",
    body: "Buka contoh undangan, coba dengan nama tamumu sendiri, lalu pesan online atau konsultasi dulu dengan admin.",
  },
  {
    title: "Bayar & unggah bukti",
    body: "Transfer sesuai paket, lalu unggah bukti pembayaran dari akunmu. Admin memverifikasinya.",
  },
  {
    title: "Kirim data lewat WhatsApp",
    body: "Kirim data mempelai, acara, foto, dan musik ke admin. Kamu tidak perlu mengisi formulir.",
  },
  {
    title: "Tim susun, undangan tayang",
    body: "Tim menyusun undanganmu. Basic: kamu kirim sendiri ke tamu. Medium & Pro: tim mengirim link personal ke setiap tamu.",
  },
] as const;

export function LandingSteps() {
  return (
    <section
      id="cara-kerja"
      aria-labelledby="cara-kerja-heading"
      className="py-20 sm:py-28"
    >
      <div className="page-shell space-y-14">
        <div data-reveal className="mx-auto max-w-2xl space-y-4 text-center">
          <p className={LP_EYEBROW}>Cara kerja</p>
          <h2 id="cara-kerja-heading" className={LP_TITLE}>
            Empat langkah, sisanya tim kami
          </h2>
          <p className={LP_LEAD}>
            Kamu cukup memilih dan mengirim data. Penyusunan undangan dikerjakan
            tim.
          </p>
        </div>
        <div data-reveal className="relative">
          <div
            aria-hidden="true"
            className="lp-steps-line absolute top-7 right-[12.5%] left-[12.5%] hidden h-0.5 bg-linear-to-r from-brand-soft via-brand to-brand-strong lg:block"
          />
          <ol className="relative grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((step, index) => (
              <li
                key={step.title}
                data-reveal
                className="flex flex-col items-center gap-4 text-center"
                style={delay(0.15 + index * 0.15)}
              >
                <span className="flex size-14 items-center justify-center rounded-full border-4 border-paper bg-brand font-display text-xl text-ink shadow-[0_10px_24px_-12px_rgb(226_111_138/0.9)]">
                  {index + 1}
                </span>
                <div className="lp-card w-full flex-1 space-y-2 p-5">
                  <h3 className="font-semibold text-ink">{step.title}</h3>
                  <p className="text-sm text-ink-soft">{step.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
