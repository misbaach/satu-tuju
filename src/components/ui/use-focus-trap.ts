"use client";

import { type RefObject, useEffect } from "react";

const FOCUSABLE =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

function focusableIn(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
    (element) => element.getClientRects().length > 0,
  );
}

function trapTab(event: KeyboardEvent, container: HTMLElement) {
  const items = focusableIn(container);
  if (items.length === 0) {
    event.preventDefault();
    return;
  }
  const first = items[0];
  const last = items[items.length - 1];
  if (!first || !last) return;
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}

/**
 * Keyboard behavior for custom overlays that are not native <dialog>s: keep Tab
 * inside, close on Escape, and return focus to the trigger on unmount.
 */
export function useFocusTrap(
  active: boolean,
  containerRef: RefObject<HTMLElement | null>,
  {
    onEscape,
    initialFocusRef,
    quietInitialFocus = false,
  }: {
    readonly onEscape?: (() => void) | undefined;
    readonly initialFocusRef?: RefObject<HTMLElement | null> | undefined;
    /**
     * Focus the first element without its focus ring, for a screen that opens on its own
     * (not from a key press); the ring shows again as soon as the keyboard is used.
     */
    readonly quietInitialFocus?: boolean;
  } = {},
) {
  useEffect(() => {
    if (!active) return;
    const container = containerRef.current;
    if (!container) return;

    const previouslyFocused =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const initial =
      initialFocusRef?.current ?? focusableIn(container)[0] ?? container;
    // focusVisible is newer than this TypeScript's DOM types; browsers without it ignore it.
    const options: FocusOptions & { focusVisible?: boolean } = {
      focusVisible: !quietInitialFocus,
    };
    initial.focus(options);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onEscape?.();
        return;
      }
      if (event.key === "Tab") {
        trapTab(event, container);
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      previouslyFocused?.focus();
    };
  }, [active, containerRef, initialFocusRef, onEscape, quietInitialFocus]);
}
