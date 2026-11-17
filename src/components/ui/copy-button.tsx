"use client";

import { useCopyToClipboard } from "./use-copy-to-clipboard";

const DEFAULT_CLASS =
  "inline-flex min-h-11 items-center rounded-md border-2 border-ink bg-surface px-3 text-xs font-semibold text-ink nb-press";

/** Copies a value (account number, amount, link); confirmed in a bubble. */
export function CopyButton({
  value,
  label = "Salin",
  copiedLabel = "Tersalin",
  className = DEFAULT_CLASS,
}: {
  readonly value: string;
  readonly label?: string;
  /** The bubble's text (or the label for a moment, outside the app shells). */
  readonly copiedLabel?: string;
  readonly className?: string;
}) {
  const { copied, copy } = useCopyToClipboard(value, `${copiedLabel}.`);
  return (
    <button type="button" onClick={() => void copy()} className={className}>
      <span aria-live="polite">{copied ? copiedLabel : label}</span>
    </button>
  );
}
