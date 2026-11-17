"use client";

import type { ReactNode } from "react";
import { useCopyToClipboard } from "@/components/ui/use-copy-to-clipboard";

/** Copies a value and confirms in a bubble; the label stays as it is. */
export function CopyLinkButton({
  value,
  notice,
  className,
  children,
}: {
  readonly value: string;
  readonly notice: string;
  readonly className: string;
  readonly children: ReactNode;
}) {
  const { copied, copy } = useCopyToClipboard(value, notice);
  return (
    <button type="button" onClick={() => void copy()} className={className}>
      {copied ? "Tersalin" : children}
    </button>
  );
}
