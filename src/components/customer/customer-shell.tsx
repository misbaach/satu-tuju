"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { initialsOf } from "@/components/app/avatar";
import { NavigationProgress } from "@/components/app/navigation-progress";
import {
  ChatIcon,
  ChevronDownIcon,
  EyeIcon,
  SignOutIcon,
} from "@/components/ui/icons";
import { ToastProvider } from "@/components/ui/toast";
import { customerPackagesPath, ROUTES } from "@/config/routes";

const NAV = [
  {
    href: ROUTES.customer,
    label: "Undangan saya",
    // The invitation pages and the orders belong to "Undangan saya".
    isActive: (path: string) =>
      path === ROUTES.customer ||
      path.startsWith(`${ROUTES.customer}/undangan`) ||
      path.startsWith(`${ROUTES.customer}/pesanan`),
  },
  {
    href: customerPackagesPath,
    label: "Paket",
    isActive: (path: string) => path.startsWith(customerPackagesPath),
  },
] as const;

const NAV_LINK =
  "inline-flex min-h-10 items-center rounded-xl px-4 text-[15px] font-medium text-ink-soft transition-colors hover:bg-paper hover:text-ink aria-[current=page]:bg-gold-soft aria-[current=page]:font-semibold aria-[current=page]:text-ink";

/** Who is signed in, with "Keluar", behind one button (top right). */
export function AccountMenu({
  name,
  email,
  signOut,
}: {
  readonly name: string;
  readonly email: string;
  readonly signOut: () => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  // biome-ignore lint/correctness/useExhaustiveDependencies: close on every navigation
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onDown = (event: MouseEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const first = name.split(/\s+/)[0] || name;
  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="inline-flex min-h-11 items-center gap-2 rounded-full border border-line bg-surface py-1 pr-3 pl-1 text-sm font-semibold text-ink hover:bg-paper"
      >
        <span
          aria-hidden="true"
          className="grid size-9 place-items-center rounded-full bg-gold-soft text-xs font-bold"
        >
          {initialsOf(name) || "?"}
        </span>
        <span className="hidden max-w-32 truncate sm:inline">{first}</span>
        <ChevronDownIcon />
        <span className="sr-only">Menu akun</span>
      </button>
      {open ? (
        <div
          role="menu"
          className="absolute right-0 z-40 mt-2 w-64 rounded-2xl border border-line bg-surface p-2 shadow-[0_12px_32px_rgb(24_20_17/0.14)]"
        >
          <div className="border-b border-line px-3 pt-1 pb-3">
            <p className="truncate text-sm font-semibold text-ink">{name}</p>
            <p className="truncate text-xs text-ink-soft">{email}</p>
          </div>
          <Link
            href={ROUTES.gallery}
            role="menuitem"
            className="mt-1 flex min-h-11 items-center gap-2.5 rounded-xl px-3 text-sm text-ink hover:bg-paper"
          >
            <EyeIcon size={16} />
            Lihat contoh undangan
          </Link>
          <form action={signOut}>
            <button
              type="submit"
              role="menuitem"
              className="flex min-h-11 w-full items-center gap-2.5 rounded-xl px-3 text-sm text-ink hover:bg-paper"
            >
              <SignOutIcon />
              Keluar
            </button>
          </form>
        </div>
      ) : null}
    </div>
  );
}

/**
 * Customer area frame (see the mockups): one top bar with "Undangan saya" and "Paket",
 * a chat with the admin, and the account menu. No sidebar, so pages get the full width.
 */
export function CustomerShell({
  account,
  chatUrl,
  children,
}: {
  readonly account: ReactNode;
  readonly chatUrl: string | null;
  readonly children: ReactNode;
}) {
  const pathname = usePathname();

  const nav = NAV.map((item) => (
    <Link
      key={item.href}
      href={item.href}
      prefetch
      aria-current={item.isActive(pathname) ? "page" : undefined}
      className={NAV_LINK}
    >
      {item.label}
    </Link>
  ));

  return (
    <ToastProvider>
      <div
        data-ui="soft"
        className="min-h-dvh bg-paper font-ui text-ink print:bg-white"
      >
        <NavigationProgress />
        <header className="sticky top-0 z-30 border-b border-line bg-surface/95 backdrop-blur print:hidden">
          <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4 sm:gap-6 sm:px-6">
            <Link
              href={ROUTES.customer}
              className="shrink-0 font-display text-lg text-ink sm:text-xl"
            >
              <span className="sm:hidden">Undangan Kita</span>
              <span className="hidden sm:inline">Undangan Digital Kita</span>
            </Link>
            <nav aria-label="Menu utama" className="hidden gap-1 sm:flex">
              {nav}
            </nav>
            <div className="ml-auto flex items-center gap-1 sm:gap-3">
              {chatUrl ? (
                <a
                  href={chatUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-[15px] text-ink-soft hover:bg-paper hover:text-ink"
                >
                  <ChatIcon size={18} />
                  <span className="hidden md:inline">Chat admin</span>
                  <span className="sr-only md:hidden">Chat admin</span>
                  <span className="sr-only"> (WhatsApp, tab baru)</span>
                </a>
              ) : null}
              {account}
            </div>
          </div>
          <nav
            aria-label="Menu utama"
            className="no-scrollbar flex gap-1 overflow-x-auto px-4 pb-2 sm:hidden"
          >
            {nav}
          </nav>
        </header>
        <main className="mx-auto w-full max-w-6xl px-4 py-5 sm:px-6 sm:py-6 print:p-0">
          {children}
        </main>
      </div>
    </ToastProvider>
  );
}
