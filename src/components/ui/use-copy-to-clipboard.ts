"use client";

import { useEffect, useState } from "react";

const RESET_AFTER_MS = 2000;

/** Copies text and reports "copied" for a moment; shared by the copy buttons. */
export function useCopyToClipboard(text: string) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), RESET_AFTER_MS);
    return () => clearTimeout(timer);
  }, [copied]);

  const copy = async () => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
  };

  return { copied, copy };
}
