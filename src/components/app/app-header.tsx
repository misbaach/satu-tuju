"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { type ReactNode, useEffect, useId, useState } from "react";
import { CloseIcon, MenuIcon, SignOutIcon } from "@/components/ui/icons";
import { Avatar } from "./avatar";
import { NavigationProgress } from "./navigation-progress";

/**
 * Header of the signed-in areas (customer dashboard, admin): brand, section links,
 * and the account with "Keluar". One row on desktop; on phones the links and account
 * open from the menu button instead of taking a second permanent row.
 */
export function AppHeader({
  homeHref,
  area,
  nav,
  account,
  signOut,
}: {
  readonly homeHref: string;
  /** Small label after the brand, e.g. "Admin". */
  readonly area?: string;
  /** NavLink elements. */
  readonly nav: ReactNode;
  readonly account?:
    | { readonly name: string; readonly detail: string }
    | undefined;
  readonly signOut: () => Promise<void>;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname();
  const menuId = useId();

  // A link was followed: the menu has done its job.
  // biome-ignore lint/correctness/useExhaustiveDependencies: reset on every navigation
  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

  return (
    <header className="sticky top-0 z-20 border-b-2 border-ink bg-surface">
      <NavigationProgress />
      <div className="page-shell grid h-16 grid-cols-[minmax(0,1fr)_auto] items-center gap-3 lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
        <Link
          href={homeHref}
          className="inline-flex min-w-0 items-center gap-2 justify-self-start"
        >
          <span className="truncate font-display text-base text-ink sm:text-lg">
            <span className="sm:hidden">Undangan Kita</span>
            <span className="hidden sm:inline">Undangan Digital Kita</span>
          </span>
          {area ? (
            <span className="shrink-0 rounded-full border-2 border-ink bg-gold px-2 py-0.5 font-sans text-[11px] font-semibold text-ink">
              {area}
            </span>
          ) : null}
        </Link>

        <nav
          aria-label="Bagian aplikasi"
          className="hidden items-center gap-1 justify-self-center lg:flex"
        >
          {nav}
        </nav>

        <div className="flex items-center gap-2 justify-self-end">
          {account ? (
            <div className="flex items-center gap-2.5">
              <Avatar name={account.name} />
              <span className="hidden max-w-40 truncate text-sm font-medium text-ink lg:block">
                {account.name}
              </span>
            </div>
          ) : null}

          <form action={signOut} className="max-lg:hidden">
            <button
              type="submit"
              aria-label="Keluar"
              className="inline-flex min-h-10 items-center gap-2 rounded-full border border-line px-3 text-sm text-ink-soft transition-colors duration-150 hover:border-ink hover:bg-muted hover:text-ink"
            >
              <SignOutIcon />
              <span className="hidden xl:inline">Keluar</span>
            </button>
          </form>

          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-expanded={menuOpen}
            aria-controls={menuId}
            aria-label={menuOpen ? "Tutup menu" : "Buka menu"}
            className="inline-flex size-10 items-center justify-center rounded-full border-2 border-ink bg-surface text-ink transition-colors duration-150 hover:bg-muted lg:hidden"
          >
            {menuOpen ? <CloseIcon /> : <MenuIcon />}
          </button>
        </div>
      </div>

      {menuOpen ? (
        <div id={menuId} className="border-t-2 border-ink bg-surface lg:hidden">
          <div className="page-shell max-h-[75dvh] space-y-3 overflow-y-auto py-3">
            <nav
              aria-label="Bagian aplikasi (menu)"
              className="grid gap-1 [&>a]:w-full [&>a]:justify-start"
            >
              {nav}
            </nav>
            {account ? (
              <div className="flex items-center gap-3 border-t border-line pt-3">
                <Avatar name={account.name} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-ink">
                    {account.name}
                  </p>
                  <p className="truncate text-xs text-ink-soft">
                    {account.detail}
                  </p>
                </div>
                <form action={signOut}>
                  <button
                    type="submit"
                    className="inline-flex min-h-10 items-center gap-2 rounded-full border-2 border-ink bg-surface px-3 text-sm font-semibold text-ink"
                  >
                    <SignOutIcon />
                    Keluar
                  </button>
                </form>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </header>
  );
}
