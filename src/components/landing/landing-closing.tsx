import Link from "next/link";
import type { CSSProperties } from "react";
import { ArrowRightIcon, WhatsAppIcon } from "@/components/ui/icons";
import { ROUTES } from "@/config/routes";
import { LP_SECONDARY, LP_TITLE } from "./landing-styles";

const DARK_BUTTON =
  "lp-button inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-ink px-6 font-semibold text-paper shadow-[0_10px_24px_-10px_rgb(24_20_17/0.6)] hover:bg-brand-ink";

/** Last call to action, above the footer. */
export function LandingClosing({
  consultationUrl,
}: {
  readonly consultationUrl: string | null;
}) {
  return (
    <section aria-labelledby="penutup-heading" className="pb-20 sm:pb-28">
      <div className="page-shell">
        <div
          data-reveal="zoom"
          className="relative overflow-hidden rounded-[2rem] bg-linear-to-br from-brand-soft via-brand-soft to-brand px-6 py-14 text-center sm:px-12 sm:py-20"
        >
          <div
            aria-hidden="true"
            className="lp-blob pointer-events-none absolute -top-24 -left-24 size-72 rounded-full bg-paper/50 blur-3xl"
          />
          <div className="relative mx-auto max-w-2xl space-y-5">
            <h2 id="penutup-heading" className={LP_TITLE}>
              Siap menyebar kabar bahagia?
            </h2>
            <p className="text-base text-ink/80 text-pretty sm:text-lg">
              Pilih tema yang kamu suka, tim kami yang menyusun sampai undangan
              siap dikirim ke tamu.
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <Link href={ROUTES.packages} className={DARK_BUTTON}>
                Pilih paket
                <ArrowRightIcon />
              </Link>
              {consultationUrl ? (
                <a
                  href={consultationUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={LP_SECONDARY}
                >
                  <WhatsAppIcon />
                  Tanya admin dulu
                  <span className="sr-only"> (WhatsApp, tab baru)</span>
                </a>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Round WhatsApp button that stays in the corner while scrolling. */
export function FloatingConsult({
  consultationUrl,
}: {
  readonly consultationUrl: string | null;
}) {
  if (!consultationUrl) return null;
  return (
    <a
      href={consultationUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Konsultasi via WhatsApp (tab baru)"
      className="lp-rise lp-button fixed right-4 bottom-4 z-40 flex size-14 items-center justify-center rounded-full bg-success text-white shadow-[0_14px_30px_-12px_rgb(24_20_17/0.55)] sm:right-6 sm:bottom-6"
      style={{ "--d": "2s" } as CSSProperties}
    >
      <WhatsAppIcon size={26} />
    </a>
  );
}
