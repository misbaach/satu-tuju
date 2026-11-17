import Link from "next/link";
import { MenuIcon } from "@/components/ui/icons";
import { ROUTES } from "@/config/routes";

// No display utility here: each link adds "hidden sm:inline-flex". A shared "inline-flex"
// would win over "hidden" and push the desktop links onto phones (wider than the screen).
const NAV_LINK =
  "min-h-11 items-center rounded-full px-3 text-sm text-ink-soft transition-colors duration-150 hover:bg-muted hover:text-ink";

/** Marketing header: static, so the pages that use it stay fully cacheable. */
export function SiteHeader() {
  return (
    <header className="border-b-2 border-ink bg-surface">
      <div className="page-shell flex h-16 items-center justify-between gap-4">
        <Link
          href={ROUTES.home}
          className="inline-flex min-h-11 min-w-0 items-center"
        >
          <span className="truncate font-display text-base text-ink sm:text-lg">
            <span className="sm:hidden">Undangan Kita</span>
            <span className="hidden sm:inline">Undangan Digital Kita</span>
          </span>
        </Link>
        <nav aria-label="Utama" className="flex items-center gap-1 text-sm">
          <Link
            href={ROUTES.gallery}
            className={`${NAV_LINK} hidden sm:inline-flex`}
          >
            Contoh
          </Link>
          <Link
            href={ROUTES.packages}
            className={`${NAV_LINK} hidden sm:inline-flex`}
          >
            Paket
          </Link>
          <Link href="/#faq" className={`${NAV_LINK} hidden sm:inline-flex`}>
            FAQ
          </Link>
          <Link
            href={ROUTES.signUp}
            className={`${NAV_LINK} hidden sm:inline-flex`}
          >
            Daftar
          </Link>
          <Link
            href={ROUTES.signIn}
            className="nb-press ml-2 inline-flex min-h-11 items-center rounded-full border-2 border-ink bg-surface px-4 text-sm font-semibold text-ink"
          >
            Masuk
          </Link>
          <details className="relative sm:hidden">
            <summary
              aria-label="Buka menu"
              className="ml-1 inline-flex size-11 cursor-pointer list-none items-center justify-center rounded-full border-2 border-ink bg-surface text-ink hover:bg-muted [&::-webkit-details-marker]:hidden"
            >
              <MenuIcon />
            </summary>
            <div className="absolute right-0 z-30 mt-2 w-56 space-y-1 rounded-xl border-2 border-ink bg-surface p-2 text-ink shadow-hard">
              {[
                { href: ROUTES.gallery, label: "Contoh" },
                { href: ROUTES.packages, label: "Paket" },
                { href: "/#faq", label: "FAQ" },
                { href: ROUTES.signUp, label: "Daftar" },
              ].map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="flex min-h-11 items-center rounded-md px-3 text-sm font-medium hover:bg-muted"
                >
                  {item.label}
                </Link>
              ))}
            </div>
          </details>
        </nav>
      </div>
    </header>
  );
}
