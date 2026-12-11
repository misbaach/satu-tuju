"use client";

import { useCopyToClipboard } from "./use-copy-to-clipboard";

/** Copies text to the clipboard and confirms for a moment. */
export function CopyTextButton({
  text,
  label,
}: {
  readonly text: string;
  readonly label: string;
}) {
  const { copied, copy } = useCopyToClipboard(text);

  return (
    <button
      type="button"
      onClick={copy}
      className="nb-press inline-flex min-h-11 items-center rounded-lg border-2 border-ink bg-surface px-3 text-sm font-semibold text-ink"
    >
      <span aria-live="polite">{copied ? "Tersalin" : label}</span>
    </button>
  );
}

/** Small square copy button for tables; the label names what is copied. */
export function CopyIconButton({
  text,
  label,
}: {
  readonly text: string;
  readonly label: string;
}) {
  const { copied, copy } = useCopyToClipboard(text);

  return (
    <button
      type="button"
      aria-label={label}
      title={copied ? "Tersalin" : label}
      onClick={copy}
      className="inline-flex size-11 items-center justify-center rounded-md border-2 border-ink bg-surface text-ink hover:bg-brand-soft"
    >
      <span aria-live="polite" className="text-xs font-bold">
        {copied ? (
          "✓"
        ) : (
          <svg
            aria-hidden="true"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <rect x="8" y="8" width="12" height="12" rx="2" />
            <path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" />
          </svg>
        )}
      </span>
    </button>
  );
}
