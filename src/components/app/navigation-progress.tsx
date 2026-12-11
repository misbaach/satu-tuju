"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";

function isInternalNavigation(event: MouseEvent): boolean {
  if (
    event.defaultPrevented ||
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey
  ) {
    return false;
  }
  const link = (event.target as Element | null)?.closest("a");
  if (!link || link.target === "_blank" || link.hasAttribute("download")) {
    return false;
  }
  const url = new URL(link.href, window.location.href);
  return (
    url.origin === window.location.origin &&
    (url.pathname !== window.location.pathname ||
      url.search !== window.location.search)
  );
}

function ProgressBar() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isNavigating, setIsNavigating] = useState(false);

  // The new URL is in place: the page arrived.
  // biome-ignore lint/correctness/useExhaustiveDependencies: reset on every URL change
  useEffect(() => {
    setIsNavigating(false);
  }, [pathname, searchParams]);

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (isInternalNavigation(event)) setIsNavigating(true);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  if (!isNavigating) return null;
  return (
    <div
      role="progressbar"
      aria-label="Memuat halaman"
      className="fixed inset-x-0 top-0 z-50 h-1 origin-left animate-[nav-progress_8s_cubic-bezier(0.1,0.7,0.2,1)_forwards] border-b border-ink bg-brand opacity-0 [animation-delay:120ms]"
    />
  );
}

/**
 * Thin pink bar while the next page is on its way. It appears only after 120 ms, so fast
 * navigations show nothing, and it never delays the page itself (unlike a loading.tsx
 * fallback, which React keeps on screen for at least ~300 ms).
 */
export function NavigationProgress() {
  return (
    <Suspense fallback={null}>
      <ProgressBar />
    </Suspense>
  );
}
