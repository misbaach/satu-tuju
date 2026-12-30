"use client";

import { useEffect } from "react";

/**
 * Rises in each `[data-reveal]` element of the landing page as it scrolls into view
 * (landing.css). Elements already on screen show at once, so nothing blinks; the page
 * stays fully visible without JavaScript because hiding starts only with `lp-js`.
 */
export function RevealOnScroll() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".lp");
    if (!root) return;
    const targets = [...root.querySelectorAll<HTMLElement>("[data-reveal]")];
    const show = (element: Element) => element.setAttribute("data-shown", "");
    if (!("IntersectionObserver" in window)) {
      targets.forEach(show);
      return;
    }
    for (const element of targets) {
      if (element.getBoundingClientRect().top < window.innerHeight)
        show(element);
    }
    root.classList.add("lp-js");
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          show(entry.target);
          observer.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.12 },
    );
    for (const element of targets) {
      if (!element.hasAttribute("data-shown")) observer.observe(element);
    }
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".lp");
    if (!root) return;
    // Smooth scroll for the in-page menu only. A global `scroll-behavior: smooth` would
    // also animate the jump to the top on every route change into this page.
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
        return;
      const link = (event.target as Element).closest<HTMLAnchorElement>(
        'a[href^="#"]',
      );
      const target = link && document.getElementById(link.hash.slice(1));
      if (!target) return;
      event.preventDefault();
      const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
      target.scrollIntoView({ behavior: still ? "auto" : "smooth" });
      history.pushState(null, "", link.hash);
      link.closest("details")?.removeAttribute("open");
    };
    root.addEventListener("click", onClick);
    return () => root.removeEventListener("click", onClick);
  }, []);
  return null;
}
