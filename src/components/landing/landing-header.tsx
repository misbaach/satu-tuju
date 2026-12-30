import Link from "next/link";
import { BrandLogo } from "@/components/app/brand-logo";
import { MenuIcon, WhatsAppIcon } from "@/components/ui/icons";
import { ROUTES } from "@/config/routes";

const SECTIONS = [
  { href: "#tema", label: "Contoh" },
  { href: "#fitur", label: "Fitur" },
  { href: "#link-personal", label: "Link personal" },
  { href: "#harga", label: "Harga" },
  { href: "#faq", label: "FAQ" },
] as const;

/** Sticky, translucent header of the landing page; its links jump to the sections. */
export function LandingHeader({
  consultationUrl,
}: {
  readonly consultationUrl: string | null;
}) {
  return (
    <header className="sticky top-0 z-40 border-b border-line/70 bg-paper/85 backdrop-blur-md">
      <div className="page-shell flex h-16 items-center justify-between gap-4">
        <Link
          href={ROUTES.home}
          className="inline-flex min-h-11 shrink-0 items-center"
        >
          <BrandLogo className="h-10 w-auto" />
        </Link>
        <nav
          aria-label="Bagian halaman"
          className="hidden items-center gap-1 lg:flex"
        >
          {SECTIONS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="inline-flex min-h-11 items-center rounded-full px-3 text-sm text-ink-soft transition-colors duration-200 hover:bg-muted hover:text-ink"
            >
              {item.label}
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <Link
            href={ROUTES.signIn}
            className="hidden min-h-11 items-center rounded-full px-4 text-sm font-semibold text-ink hover:bg-muted sm:inline-flex"
          >
            Masuk
          </Link>
          {consultationUrl ? (
            <a
              href={consultationUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="lp-button inline-flex min-h-11 items-center gap-2 rounded-full bg-brand px-4 text-sm font-semibold text-ink shadow-[0_8px_20px_-10px_rgb(226_111_138/0.9)] hover:bg-brand-strong"
            >
              <WhatsAppIcon />
              Konsultasi
              <span className="sr-only"> lewat WhatsApp (tab baru)</span>
            </a>
          ) : null}
          <details className="relative lg:hidden">
            <summary
              aria-label="Buka menu"
              className="inline-flex size-11 cursor-pointer list-none items-center justify-center rounded-full border border-line bg-surface text-ink hover:bg-muted [&::-webkit-details-marker]:hidden"
            >
              <MenuIcon />
            </summary>
            <div className="absolute right-0 z-50 mt-2 w-56 space-y-1 rounded-2xl border border-line bg-surface p-2 text-ink shadow-[0_18px_40px_-20px_rgb(24_20_17/0.4)]">
              {SECTIONS.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  className="flex min-h-11 items-center rounded-xl px-3 text-sm font-medium hover:bg-muted"
                >
                  {item.label}
                </a>
              ))}
              <Link
                href={ROUTES.signIn}
                className="flex min-h-11 items-center rounded-xl px-3 text-sm font-medium hover:bg-muted sm:hidden"
              >
                Masuk
              </Link>
            </div>
          </details>
        </div>
      </div>
    </header>
  );
}
