"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import {
  CloseIcon,
  MenuIcon,
  SearchIcon,
  SignOutIcon,
} from "@/components/ui/icons";
import { ToastProvider } from "@/components/ui/toast";
import { useFocusTrap } from "@/components/ui/use-focus-trap";
import { NavigationProgress } from "./navigation-progress";

function Brand({
  homeHref,
  area,
}: {
  readonly homeHref: string;
  readonly area?: string | undefined;
}) {
  return (
    <Link
      href={homeHref}
      className="inline-flex min-h-11 min-w-0 items-center gap-2 font-display text-base text-ink lg:text-sm"
    >
      <span className="truncate">
        <span className="sm:hidden">Undangan Kita</span>
        <span className="hidden sm:inline">Undangan Digital Kita</span>
      </span>
      {area ? (
        <span className="shrink-0 rounded-full border-2 border-ink bg-gold px-1.5 py-px font-sans text-xs font-semibold">
          {area}
        </span>
      ) : null}
    </Link>
  );
}

function ShellSearch({ action }: { readonly action: string }) {
  return (
    <search className="block border-b border-line p-3">
      <form action={action}>
        <label className="flex min-h-11 items-center gap-2 rounded-lg border-2 border-ink bg-surface px-2.5 text-ink-soft focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ink">
          <SearchIcon />
          <span className="sr-only">Cari pesanan atau undangan</span>
          <input
            type="search"
            name="q"
            placeholder="Cari pesanan / undangan"
            className="min-h-11 w-full bg-transparent text-sm text-ink outline-none"
          />
        </label>
      </form>
    </search>
  );
}

export interface BottomNavItem {
  readonly href: string;
  readonly label: string;
  readonly icon: ReactNode;
  /** Sub-paths that belong to this tab. */
  readonly alsoActiveFor?: readonly string[];
  readonly exact?: boolean;
}

function isBottomNavActive(item: BottomNavItem, pathname: string): boolean {
  const paths = [item.href, ...(item.alsoActiveFor ?? [])];
  return paths.some((path) =>
    item.exact
      ? pathname === path
      : pathname === path || pathname.startsWith(`${path}/`),
  );
}

function SignOut({ signOut }: { readonly signOut: () => Promise<void> }) {
  return (
    <form action={signOut}>
      <button
        type="submit"
        className="flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-sm font-medium text-ink-soft transition-colors duration-150 hover:bg-muted hover:text-ink"
      >
        <SignOutIcon />
        Keluar
      </button>
    </form>
  );
}

/**
 * Frame of the signed-in areas: a vertical sidebar on large screens and a top bar that
 * opens the same links as a drawer on phones. The chrome does not depend on the page, so
 * it can be shared by a layout and stay mounted across navigations.
 */
export function SidebarShell({
  homeHref,
  area,
  navLabel,
  nav,
  account,
  footer,
  signOut,
  searchAction,
  bottomNav,
  toolbar,
  children,
}: {
  readonly homeHref: string;
  /** Small label after the brand, e.g. "Admin" or "Akun". */
  readonly area?: string | undefined;
  readonly navLabel: string;
  /** Admin-only global search; renders a GET form posting `q` to this path. */
  readonly searchAction?: string | undefined;
  /** Phone-only primary tabs, e.g. Pesanan · Undangan · Paket. */
  readonly bottomNav?: readonly BottomNavItem[] | undefined;
  /** NavLink elements, rendered in the sidebar and in the mobile drawer. */
  readonly nav: ReactNode;
  /** Signed-in identity, streamed behind its own Suspense boundary. */
  readonly account?: ReactNode;
  /** Extra links above "Keluar", e.g. "Bantuan" or "Lihat situs". */
  readonly footer?: ReactNode;
  readonly signOut: () => Promise<void>;
  /** Context bar under the top bar, e.g. the invitation steps. */
  readonly toolbar?: ReactNode;
  readonly children: ReactNode;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname();
  const menuId = useId();
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLDivElement>(null);
  const closeMenu = useCallback(() => setMenuOpen(false), []);

  // A link was followed: the drawer has done its job.
  // biome-ignore lint/correctness/useExhaustiveDependencies: reset on every navigation
  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useFocusTrap(menuOpen, drawerRef, {
    onEscape: closeMenu,
    initialFocusRef: closeButtonRef,
  });

  useEffect(() => {
    if (!menuOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [menuOpen]);

  const brand = <Brand homeHref={homeHref} area={area} />;

  return (
    <ToastProvider>
      <div className="min-h-dvh bg-paper lg:grid lg:grid-cols-[248px_minmax(0,1fr)]">
        <NavigationProgress />

        <aside className="sticky top-0 hidden h-dvh flex-col border-r-2 border-ink bg-surface lg:flex">
          <div className="border-b-2 border-ink px-4 py-3">{brand}</div>
          {searchAction ? <ShellSearch action={searchAction} /> : null}
          <nav
            aria-label={navLabel}
            className="flex flex-1 flex-col gap-1 overflow-y-auto p-3"
          >
            {nav}
          </nav>
          <div className="space-y-2 border-t-2 border-ink p-3">
            {account}
            {footer}
            <SignOut signOut={signOut} />
          </div>
        </aside>

        <div className="min-w-0">
          <header className="sticky top-0 z-30 border-b-2 border-ink bg-surface lg:hidden">
            <div className="page-shell flex h-14 items-center justify-between gap-3">
              {brand}
              <button
                type="button"
                onClick={() => setMenuOpen(true)}
                aria-expanded={menuOpen}
                aria-controls={menuId}
                aria-haspopup="dialog"
                aria-label="Buka menu"
                className="inline-flex size-11 shrink-0 items-center justify-center rounded-full border-2 border-ink bg-surface text-ink transition-colors duration-150 hover:bg-muted"
              >
                <MenuIcon />
              </button>
            </div>
          </header>

          {toolbar ? (
            <div className="border-b-2 border-ink bg-surface">
              <div className="page-shell flex items-start gap-3 py-1">
                {toolbar}
              </div>
            </div>
          ) : null}

          <main
            className={
              bottomNav
                ? "page-shell pt-6 pb-28 sm:pt-8 lg:pb-8"
                : "page-shell py-6 sm:py-8"
            }
          >
            {children}
          </main>
        </div>

        {bottomNav && bottomNav.length > 0 ? (
          <nav
            aria-label="Menu utama"
            className="fixed inset-x-0 bottom-0 z-30 border-t-2 border-ink bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden"
          >
            <ul className="flex">
              {bottomNav.map((item) => (
                <li key={item.href} className="flex-1">
                  <Link
                    href={item.href}
                    aria-current={
                      isBottomNavActive(item, pathname) ? "page" : undefined
                    }
                    className="flex min-h-14 flex-col items-center justify-center gap-0.5 px-1 text-xs font-medium text-ink-soft aria-[current=page]:bg-gold-soft aria-[current=page]:text-ink"
                  >
                    <span className="[&>svg]:size-5">{item.icon}</span>
                    {item.label}
                  </Link>
                </li>
              ))}
              <li className="flex-1">
                <button
                  type="button"
                  onClick={() => setMenuOpen(true)}
                  aria-expanded={menuOpen}
                  aria-controls={menuId}
                  aria-haspopup="dialog"
                  className="flex min-h-14 w-full flex-col items-center justify-center gap-0.5 px-1 text-xs font-medium text-ink-soft hover:bg-muted"
                >
                  <span className="[&>svg]:size-5">
                    <MenuIcon />
                  </span>
                  Lainnya
                </button>
              </li>
            </ul>
          </nav>
        ) : null}

        {menuOpen ? (
          <div className="fixed inset-0 z-40 lg:hidden">
            <button
              type="button"
              aria-label="Tutup menu"
              onClick={closeMenu}
              className="absolute inset-0 bg-ink/40"
            />
            <div
              ref={drawerRef}
              id={menuId}
              role="dialog"
              aria-modal="true"
              aria-label={navLabel}
              className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col border-r-2 border-ink bg-surface shadow-hard-lg"
            >
              <div className="flex items-center justify-between gap-3 border-b-2 border-ink px-4 py-3">
                {brand}
                <button
                  ref={closeButtonRef}
                  type="button"
                  onClick={closeMenu}
                  aria-label="Tutup menu"
                  className="inline-flex size-11 shrink-0 items-center justify-center rounded-full border-2 border-ink bg-surface text-ink transition-colors duration-150 hover:bg-muted"
                >
                  <CloseIcon />
                </button>
              </div>
              {searchAction ? <ShellSearch action={searchAction} /> : null}
              <nav
                aria-label={navLabel}
                className="flex flex-1 flex-col gap-1 overflow-y-auto p-3"
              >
                {nav}
              </nav>
              <div className="space-y-2 border-t-2 border-ink p-3">
                {account}
                {footer}
                <SignOut signOut={signOut} />
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </ToastProvider>
  );
}
