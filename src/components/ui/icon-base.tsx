import type { ReactNode } from "react";

/** Shared 24px line-icon frame; each surface sets its own size and stroke. */
export function IconSvg({
  children,
  size,
  strokeWidth = 1.8,
  className,
}: {
  readonly children: ReactNode;
  readonly size?: number;
  readonly strokeWidth?: number;
  readonly className?: string;
}) {
  return (
    <svg
      aria-hidden="true"
      {...(size ? { width: size, height: size } : {})}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {children}
    </svg>
  );
}
