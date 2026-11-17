"use client";

import { useEffect } from "react";

/** Sent by the "Buka Undangan" screen as it starts to lift away. */
export const INVITATION_OPEN_EVENT = "invitation:open";

function canAnimate(): boolean {
  return (
    "IntersectionObserver" in window &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function isOnScreen(element: Element): boolean {
  const box = element.getBoundingClientRect();
  return box.top < window.innerHeight && box.bottom > 0;
}

/** Starts the reveal on one invitation; returns how to stop it. */
function startReveal(root: HTMLElement): () => void {
  const sections = [...root.querySelectorAll<HTMLElement>("[data-block]")];
  const show = (section: Element) => section.setAttribute("data-inview", "");
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        show(entry.target);
        observer.unobserve(entry.target);
      }
    },
    { rootMargin: "0px 0px -8% 0px", threshold: 0.04 },
  );
  const watch = () => {
    for (const section of sections) {
      if (!section.hasAttribute("data-inview")) observer.observe(section);
    }
  };

  // Behind a "Buka Undangan" screen nothing is visible yet: everything waits and animates
  // in as the screen lifts. Otherwise what is already on screen stays put (no flicker).
  const gated = root.querySelector('[data-part="opening"]') !== null;
  if (!gated) {
    for (const section of sections) if (isOnScreen(section)) show(section);
  }
  root.setAttribute("data-motion-ready", "");
  if (gated) {
    window.addEventListener(INVITATION_OPEN_EVENT, watch, { once: true });
  } else {
    watch();
  }
  return () => {
    observer.disconnect();
    window.removeEventListener(INVITATION_OPEN_EVENT, watch);
    root.removeAttribute("data-motion-ready");
  };
}

/**
 * "Full Motion": marks the page ready and each section as it scrolls into view, which
 * motion.css turns into the reveal animation. Does nothing for guests who ask for reduced
 * motion, so nothing is ever hidden for them.
 */
export function MotionReveal() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>('[data-motion="full"]');
    if (!root || !canAnimate()) return;
    return startReveal(root);
  }, []);
  return null;
}
