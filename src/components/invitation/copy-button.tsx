"use client";

import { useCopyToClipboard } from "@/components/ui/use-copy-to-clipboard";

/** "Salin" with a short confirmation; used for account numbers and addresses. */
export function CopyButton({
  value,
  label,
}: {
  readonly value: string;
  readonly label: string;
}) {
  const { copied, copy } = useCopyToClipboard(value);

  return (
    <button
      type="button"
      onClick={copy}
      className="mt-3 inline-flex min-h-11 items-center rounded-full border border-(--inv-button) px-5 text-sm font-medium text-(--inv-button)"
    >
      <span aria-live="polite">{copied ? "Tersalin" : label}</span>
    </button>
  );
}
