"use client";

import type { KeyboardEvent, RefObject } from "react";

/**
 * Arrow-key support for a tablist: Left/Right wrap, Home/End jump to the edges.
 * The tab is selected as focus moves.
 */
export function useTabRoving<T extends string>({
  values,
  current,
  onSelect,
  tabsRef,
}: {
  readonly values: readonly T[];
  readonly current: T;
  readonly onSelect: (value: T) => void;
  readonly tabsRef: RefObject<Array<HTMLButtonElement | null>>;
}) {
  return (event: KeyboardEvent<HTMLButtonElement>) => {
    const index = values.indexOf(current);
    if (index === -1) return;

    let next = index;
    switch (event.key) {
      case "ArrowRight":
        next = (index + 1) % values.length;
        break;
      case "ArrowLeft":
        next = (index - 1 + values.length) % values.length;
        break;
      case "Home":
        next = 0;
        break;
      case "End":
        next = values.length - 1;
        break;
      default:
        return;
    }

    event.preventDefault();
    const value = values[next];
    if (value === undefined) return;
    onSelect(value);
    tabsRef.current[next]?.focus();
  };
}
