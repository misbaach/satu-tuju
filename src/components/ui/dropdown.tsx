"use client";

import { usePathname } from "next/navigation";
import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import { ChevronDownIcon } from "./icons";

/**
 * "Filter ▾", "Lainnya ▾": a button that opens a small panel under it. Closes on a click
 * outside, Escape, or when a link inside it is followed.
 */
export function Dropdown({
  label,
  children,
  align = "left",
  width = "w-64",
  active = false,
}: {
  readonly label: ReactNode;
  readonly children: ReactNode;
  readonly align?: "left" | "right";
  readonly width?: string;
  /** Something in the panel is applied (e.g. a filter): the button says so. */
  readonly active?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const panelId = useId();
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

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-controls={panelId}
        className={`inline-flex min-h-11 items-center gap-2 rounded-xl border px-4 text-sm font-medium whitespace-nowrap transition-colors duration-150 hover:bg-paper ${active ? "border-ink bg-brand-soft text-ink" : "border-line bg-surface text-ink"}`}
      >
        {label}
        <ChevronDownIcon />
      </button>
      {open ? (
        // A followed link (a filter) is the end of the job, even on the same page.
        // biome-ignore lint/a11y/noStaticElementInteractions: closes after a link inside is used
        // biome-ignore lint/a11y/useKeyWithClickEvents: the links handle the keyboard themselves
        <div
          id={panelId}
          onClick={(event) => {
            if ((event.target as HTMLElement).closest("a")) setOpen(false);
          }}
          className={`absolute z-30 mt-2 rounded-2xl border border-line bg-surface p-3 shadow-[0_12px_32px_rgb(24_20_17/0.14)] ${width} ${align === "right" ? "right-0" : "left-0"}`}
        >
          {children}
        </div>
      ) : null}
    </div>
  );
}
