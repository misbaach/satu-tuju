"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/**
 * Reloads the page's data every `every` seconds while the tab is visible: the team may
 * finish while the customer waits. Renders nothing.
 */
export function AutoRefresh({ every }: { readonly every: number }) {
  const router = useRouter();
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, every * 1000);
    return () => window.clearInterval(timer);
  }, [every, router]);
  return null;
}
