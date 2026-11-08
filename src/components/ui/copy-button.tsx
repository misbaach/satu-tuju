"use client";

import { useEffect, useRef, useState } from "react";

const DEFAULT_CLASS =
  "inline-flex min-h-11 items-center rounded-md border-2 border-ink bg-surface px-3 text-xs font-semibold text-ink nb-press";

/** Copies a value (account number, amount, link) and confirms it briefly. */
export function CopyButton({
  value,
  label = "Salin",
  copiedLabel = "Tersalin",
  className = DEFAULT_CLASS,
}: {
  readonly value: string;
  readonly label?: string;
  readonly copiedLabel?: string;
  readonly className?: string;
}) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button type="button" onClick={() => void copy()} className={className}>
      <span aria-live="polite">{copied ? copiedLabel : label}</span>
    </button>
  );
}
