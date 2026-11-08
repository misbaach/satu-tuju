import { cacheLife } from "next/cache";
import Link from "next/link";
import { ROUTES } from "@/config/routes";

/** Cached so static pages may show it; it changes once a year anyway. */
async function CopyrightYear() {
  "use cache";
  cacheLife("days");
  return new Date().getFullYear();
}

export function SiteFooter({
  helpUrl,
}: {
  readonly helpUrl?: string | null | undefined;
}) {
  return (
    <footer className="border-t-2 border-ink">
      <div className="page-shell flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-8 text-sm text-ink-soft">
        <p>
          © <CopyrightYear /> Undangan Digital Kita
        </p>
        <nav
          aria-label="Kaki halaman"
          className="flex flex-wrap items-center gap-1"
        >
          <Link
            href={ROUTES.gallery}
            className="inline-flex min-h-11 items-center px-1 hover:text-ink"
          >
            Contoh
          </Link>
          <Link
            href={ROUTES.packages}
            className="inline-flex min-h-11 items-center px-1 hover:text-ink"
          >
            Paket
          </Link>
          <Link
            href="/#faq"
            className="inline-flex min-h-11 items-center px-1 hover:text-ink"
          >
            FAQ
          </Link>
          <Link
            href={ROUTES.signUp}
            className="inline-flex min-h-11 items-center px-1 hover:text-ink"
          >
            Daftar
          </Link>
          <Link
            href={ROUTES.signIn}
            className="inline-flex min-h-11 items-center px-1 hover:text-ink"
          >
            Masuk
          </Link>
          <Link
            href={ROUTES.privacy}
            className="inline-flex min-h-11 items-center px-1 hover:text-ink"
          >
            Privasi
          </Link>
          <Link
            href={ROUTES.terms}
            className="inline-flex min-h-11 items-center px-1 hover:text-ink"
          >
            Syarat
          </Link>
          {helpUrl ? (
            <a
              href={helpUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center px-1 hover:text-ink"
            >
              Kontak
              <span className="sr-only"> via WhatsApp (tab baru)</span>
            </a>
          ) : null}
        </nav>
      </div>
    </footer>
  );
}
