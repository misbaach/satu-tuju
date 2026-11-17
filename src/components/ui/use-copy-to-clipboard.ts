"use client";

import { useEffect, useState } from "react";
import { useOptionalToast } from "./toast";

const RESET_AFTER_MS = 2000;

/**
 * Copies text and confirms it: in a bubble (toast) inside the app shells, otherwise by
 * reporting "copied" for a moment so the button can change its label.
 */
export function useCopyToClipboard(text: string, notice = "Tersalin.") {
  const [copied, setCopied] = useState(false);
  const notify = useOptionalToast();

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), RESET_AFTER_MS);
    return () => clearTimeout(timer);
  }, [copied]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      notify?.toast("Gagal menyalin. Coba lagi.", "error");
      return;
    }
    if (notify) notify.toast(notice);
    else setCopied(true);
  };

  return { copied, copy };
}
