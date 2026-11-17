"use client";

import {
  type ReactNode,
  startTransition,
  useEffect,
  useState,
  useSyncExternalStore,
} from "react";

/** The value never changes after hydration, so there is nothing to listen to. */
const noSubscription = () => () => {
  // Nothing to unsubscribe.
};

/**
 * True while React hydrates server HTML, false on a client render. Read from the store
 * snapshots React itself picks (server snapshot during hydration), so it is right even
 * for a Suspense boundary that hydrates after the rest of the page.
 */
function useIsHydrating(): boolean {
  return useSyncExternalStore(
    noSubscription,
    () => false,
    () => true,
  );
}

/**
 * Heavy content (a long form, a big table) mounts one step after the rest of the page
 * on a client navigation, so the header and tabs answer the click within a frame or two
 * and the heavy part follows right after. While hydrating server HTML it renders at
 * once, so the HTML is complete and hydration matches.
 */
export function DeferredRender({
  children,
  fallback,
}: {
  readonly children: ReactNode;
  /** Same size as the content, so nothing jumps when it arrives. */
  readonly fallback: ReactNode;
}) {
  const hydrating = useIsHydrating();
  const [show, setShow] = useState(hydrating);

  useEffect(() => {
    if (show) return;
    startTransition(() => setShow(true));
  }, [show]);

  return show ? children : fallback;
}

/** A plain block in the page's colours, for DeferredRender's fallback. */
export function BlockPlaceholder({ height }: { readonly height: string }) {
  return (
    <div
      aria-hidden="true"
      className="animate-pulse rounded-2xl bg-muted/60"
      style={{ height }}
    />
  );
}
