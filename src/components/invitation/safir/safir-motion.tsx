"use client";

import { useEffect } from "react";
import { INVITATION_OPEN_EVENT } from "../motion-reveal";

/** Scenes not nested in another scene (cards inside an event band play with the band). */
function outerScenes(root: HTMLElement): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>("[data-sf-scene]")].filter(
    (scene) => !scene.parentElement?.closest("[data-sf-scene]"),
  );
}

function isOnScreen(element: Element): boolean {
  const box = element.getBoundingClientRect();
  return box.top < window.innerHeight && box.bottom > 0;
}

/**
 * Safir's Full Motion: plays each scene's entrances (safir.css) when it scrolls into view.
 * Scenes that share a screen in the reference video keep its rhythm: one with
 * `data-sf-after="1.75"` starts 1.75 s after the scene above it started, or right away if
 * that was long ago; `data-sf-join` names a scene kind it starts together with.
 */
function startSafirMotion(root: HTMLElement): () => void {
  const scenes = outerScenes(root);
  const startedAt = new Map<HTMLElement, number>();
  const timers: number[] = [];

  const play = (scene: HTMLElement) => {
    if (startedAt.has(scene)) return;
    const previous = scenes[scenes.indexOf(scene) - 1];
    const previousStart = previous ? startedAt.get(previous) : undefined;
    let wait = 0;
    if (previous && previousStart !== undefined) {
      const joins = scene.dataset.sfJoin === previous.dataset.sfScene;
      const after = joins ? 0 : Number(scene.dataset.sfAfter ?? Number.NaN);
      if (!Number.isNaN(after)) {
        wait = Math.max(0, previousStart + after * 1000 - performance.now());
      }
    }
    startedAt.set(scene, performance.now() + wait);
    timers.push(
      window.setTimeout(() => scene.setAttribute("data-sf-play", ""), wait),
    );
  };

  const observer = new IntersectionObserver(
    (entries) => {
      // Top to bottom, so a scene never waits on one below it.
      const visible = entries
        .filter((entry) => entry.isIntersecting)
        .map((entry) => entry.target as HTMLElement)
        .sort((a, b) => scenes.indexOf(a) - scenes.indexOf(b));
      for (const scene of visible) {
        play(scene);
        observer.unobserve(scene);
      }
    },
    { rootMargin: "0px 0px -10% 0px", threshold: 0.15 },
  );
  const watch = () => {
    for (const scene of scenes) {
      if (!startedAt.has(scene)) observer.observe(scene);
    }
  };

  // Behind the envelope nothing shows yet: everything plays once it opens. Without one,
  // what is already on screen stays as it is (no flash of hidden content).
  const gated = root.querySelector('[data-part="opening"]') !== null;
  if (!gated) {
    for (const scene of scenes) {
      if (isOnScreen(scene)) {
        scene.setAttribute("data-sf-still", "");
        startedAt.set(scene, Number.NEGATIVE_INFINITY);
      }
    }
  }
  root.setAttribute("data-sf-ready", "");
  if (gated) {
    window.addEventListener(INVITATION_OPEN_EVENT, watch, { once: true });
  } else {
    watch();
  }
  return () => {
    observer.disconnect();
    for (const timer of timers) window.clearTimeout(timer);
    window.removeEventListener(INVITATION_OPEN_EVENT, watch);
    root.removeAttribute("data-sf-ready");
    for (const scene of scenes) {
      scene.removeAttribute("data-sf-play");
      scene.removeAttribute("data-sf-still");
    }
  };
}

export function SafirMotion() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>(
      '[data-decor="safir"][data-motion="full"]',
    );
    if (
      !root ||
      !("IntersectionObserver" in window) ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    return startSafirMotion(root);
  }, []);
  return null;
}
