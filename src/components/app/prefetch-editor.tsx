"use client";

import { useEffect } from "react";

/**
 * The editor is a large, separately loaded chunk (Puck, ~190 KB). Fetching it while the
 * team's invitation page is idle makes the first "Buka editor" feel instant. Skipped on phones
 * and with Data Saver: the editor is a laptop tool, and mobile data is not free.
 */
export function PrefetchEditor() {
  useEffect(() => {
    const connection = (
      navigator as Navigator & { connection?: { saveData?: boolean } }
    ).connection;
    if (
      connection?.saveData ||
      !window.matchMedia("(min-width: 768px)").matches
    ) {
      return;
    }
    const load = () => {
      void import("@/editor/invitation-editor");
    };
    if ("requestIdleCallback" in window) {
      const handle = window.requestIdleCallback(load, { timeout: 4000 });
      return () => window.cancelIdleCallback(handle);
    }
    const timer = setTimeout(load, 2000);
    return () => clearTimeout(timer);
  }, []);
  return null;
}
