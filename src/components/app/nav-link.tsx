"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

const VARIANT_CLASSES = {
  /** Horizontal bars: a soft pill marks the current section. */
  tab: "relative inline-flex min-h-10 shrink-0 items-center rounded-full border border-transparent px-3 text-sm font-medium text-ink-soft transition-colors duration-150 hover:bg-muted hover:text-ink aria-[current=page]:border-ink aria-[current=page]:bg-brand-soft aria-[current=page]:text-ink aria-[current=page]:shadow-hard-sm sm:px-3.5",
  /** Admin sidebar (see the mockups): the current section is a soft pink row. */
  sidebar:
    "flex min-h-11 shrink-0 items-center gap-3 rounded-xl px-3 text-[15px] font-medium text-ink-soft transition-colors duration-150 hover:bg-paper hover:text-ink aria-[current=page]:bg-brand-soft aria-[current=page]:font-semibold aria-[current=page]:text-ink",
} as const;

/**
 * Link that marks the current section (aria-current), also on its sub-pages unless
 * `exact`. `exclude` lists sub-paths that belong to another link.
 */
export function NavLink({
  href,
  exact = false,
  exclude = [],
  alsoActiveFor = [],
  variant = "tab",
  prefetch,
  badge,
  children,
}: {
  readonly href: string;
  readonly exact?: boolean;
  readonly exclude?: readonly string[];
  /** Sub-pages that belong to this section although they live under another path. */
  readonly alsoActiveFor?: readonly string[];
  readonly variant?: keyof typeof VARIANT_CLASSES;
  readonly prefetch?: boolean;
  /** Count on the right, e.g. orders waiting for the admin. */
  readonly badge?: ReactNode;
  readonly children: ReactNode;
}) {
  const pathname = usePathname();
  const alsoActive = alsoActiveFor.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );
  const isActive =
    !exclude.some((path) => pathname.startsWith(path)) &&
    (pathname === href ||
      (!exact && pathname.startsWith(`${href}/`)) ||
      alsoActive);
  return (
    <Link
      href={href}
      prefetch={prefetch}
      aria-current={isActive ? "page" : undefined}
      className={VARIANT_CLASSES[variant]}
    >
      {children}
      {badge ? <span className="ml-auto">{badge}</span> : null}
    </Link>
  );
}
