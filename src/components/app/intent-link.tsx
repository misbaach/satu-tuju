"use client";

import Link from "next/link";
import { type ComponentProps, useState } from "react";

/**
 * A link that loads its page's data once the user shows intent (hover, touch, focus),
 * so the click usually finds it ready. For long lists, where prefetching every row as it
 * scrolls into view would cost one server request per row. Before intent it still
 * prefetches the shared App Shell ("auto"); see the Next.js prefetching guide.
 */
export function IntentLink({
  onMouseEnter,
  onFocus,
  onTouchStart,
  ...props
}: Omit<ComponentProps<typeof Link>, "prefetch">) {
  const [active, setActive] = useState(false);
  return (
    <Link
      {...props}
      prefetch={active ? true : "auto"}
      onMouseEnter={(event) => {
        setActive(true);
        onMouseEnter?.(event);
      }}
      onFocus={(event) => {
        setActive(true);
        onFocus?.(event);
      }}
      onTouchStart={(event) => {
        setActive(true);
        onTouchStart?.(event);
      }}
    />
  );
}
