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
import { CloseIcon, MenuIcon, SearchIcon } from "@/components/ui/icons";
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
      className="inline-flex min-w-0 flex-col items-start gap-1.5 text-ink"
    >
      <span className="font-display text-xl leading-tight lg:text-[22px]">
        Undangan Digital Kita
      </span>
      {area ? (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-gold-soft px-2.5 py-0.5 text-xs font-semibold text-[#7a5200]">
          <span
            aria-hidden="true"
            className="size-1.5 rounded-full bg-current"
          />
          {area}
        </span>
      ) : null}
    </Link>
  );
}

/** "Cari…" with ⌘K / Ctrl K: the shortcut focuses the field from anywhere. */
function ShellSearch({
  action,
  inputRef,
}: {
  readonly action: string;
  readonly inputRef?: React.Ref<HTMLInputElement>;
}) {
  const [shortcut, setShortcut] = useState("Ctrl K");
  useEffect(() => {
    if (/Mac|iPhone|iPad/.test(navigator.platform)) setShortcut("⌘K");
  }, []);
  return (
    <search className="block">
      <form action={action}>
        <label className="flex min-h-11 items-center gap-2 rounded-xl border border-line bg-surface px-3 text-ink-soft focus-within:border-ink focus-within:ring-2 focus-within:ring-gold/40">
          <SearchIcon />
          <span className="sr-only">Cari pesanan atau undangan</span>
          <input
            ref={inputRef}
            type="search"
            name="q"
            placeholder="Cari…"
            className="min-h-11 w-full min-w-0 bg-transparent text-sm text-ink outline-none placeholder:text-ink-soft"
          />
          <kbd className="shrink-0 font-sans text-xs text-ink-soft">
            {shortcut}
          </kbd>
        </label>
      </form>
    </search>
  );
}

/** Who is signed in, then "Lihat situs · Keluar" as two quiet links. */
function Foot({
  account,
  siteHref,
  signOut,
}: {
  readonly account: ReactNode;
  readonly siteHref: string;
  readonly signOut: () => Promise<void>;
}) {
  return (
    <div className="space-y-3 border-t border-line px-1 pt-4">
      {account}
      <div className="flex items-center gap-1.5 text-sm text-ink-soft">
        <Link
          href={siteHref}
          // Rarely used from the console; no need to prefetch the public site.
          prefetch={false}
          className="inline-flex min-h-9 items-center underline underline-offset-4 hover:text-ink"
        >
          Lihat situs ↗
        </Link>
        <span aria-hidden="true">·</span>
        <form action={signOut}>
          <button
            type="submit"
            className="inline-flex min-h-9 items-center underline underline-offset-4 hover:text-ink"
          >
            Keluar
          </button>
        </form>
      </div>
    </div>
  );
}

/**
 * Frame of the admin console (see the admin mockups): a sidebar on large screens and a
 * top bar that opens the same links as a drawer on phones. The chrome does not depend on
 * the page, so a layout can share it and keep it mounted across navigations.
 */
export function SidebarShell({
  homeHref,
  siteHref,
  area,
  navLabel,
  nav,
  account,
  signOut,
  searchAction,
  children,
}: {
  readonly homeHref: string;
  /** "Lihat situs". */
  readonly siteHref: string;
  /** Small pill under the brand, e.g. "Admin". */
  readonly area?: string | undefined;
  readonly navLabel: string;
  /** Global search; renders a GET form posting `q` to this path. */
  readonly searchAction?: string | undefined;
  /** NavLink elements, rendered in the sidebar and in the mobile drawer. */
  readonly nav: ReactNode;
  /** Signed-in identity, streamed behind its own Suspense boundary. */
  readonly account?: ReactNode;
  readonly signOut: () => Promise<void>;
  readonly children: ReactNode;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname();
  const menuId = useId();
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const closeMenu = useCallback(() => setMenuOpen(false), []);

  // A link was followed: the drawer has done its job.
  // biome-ignore lint/correctness/useExhaustiveDependencies: reset on every navigation
  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  // ⌘K / Ctrl K: jump to the search field (the drawer's on phones).
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        if (searchRef.current?.offsetParent) {
          searchRef.current.focus();
        } else {
          setMenuOpen(true);
        }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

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
  const foot = <Foot account={account} siteHref={siteHref} signOut={signOut} />;

  return (
    <ToastProvider>
      <div
        data-ui="admin"
        className="min-h-dvh bg-paper font-ui lg:grid lg:grid-cols-[256px_minmax(0,1fr)]"
      >
        <NavigationProgress />

        <div className="hidden border-r border-line bg-surface lg:block">
          <aside className="sticky top-0 flex h-dvh flex-col gap-5 px-4 pt-7 pb-5">
            <div className="px-2">{brand}</div>
            {searchAction ? (
              <ShellSearch action={searchAction} inputRef={searchRef} />
            ) : null}
            <nav
              aria-label={navLabel}
              className="flex flex-1 flex-col gap-1 overflow-y-auto"
            >
              {nav}
            </nav>
            {foot}
          </aside>
        </div>

        <div className="min-w-0">
          <header className="sticky top-0 z-30 border-b border-line bg-surface lg:hidden">
            <div className="page-shell flex h-14 items-center justify-between gap-3">
              <Link
                href={homeHref}
                className="inline-flex min-h-11 items-center gap-2 font-display text-lg text-ink"
              >
                Undangan Kita
                {area ? (
                  <span className="rounded-full bg-gold-soft px-2 py-0.5 font-ui text-xs font-semibold text-[#7a5200]">
                    {area}
                  </span>
                ) : null}
              </Link>
              <button
                type="button"
                onClick={() => setMenuOpen(true)}
                aria-expanded={menuOpen}
                aria-controls={menuId}
                aria-haspopup="dialog"
                aria-label="Buka menu"
                className="inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-line bg-surface text-ink transition-colors duration-150 hover:bg-muted"
              >
                <MenuIcon />
              </button>
            </div>
          </header>

          <main className="page-shell py-6 lg:py-8">{children}</main>
        </div>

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
              className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col gap-4 border-r border-line bg-surface px-4 pt-4 pb-5"
            >
              <div className="flex items-start justify-between gap-3 px-2">
                {brand}
                <button
                  ref={closeButtonRef}
                  type="button"
                  onClick={closeMenu}
                  aria-label="Tutup menu"
                  className="inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-line bg-surface text-ink transition-colors duration-150 hover:bg-muted"
                >
                  <CloseIcon />
                </button>
              </div>
              {searchAction ? <ShellSearch action={searchAction} /> : null}
              <nav
                aria-label={navLabel}
                className="flex flex-1 flex-col gap-1 overflow-y-auto"
              >
                {nav}
              </nav>
              {foot}
            </div>
          </div>
        ) : null}
      </div>
    </ToastProvider>
  );
}
