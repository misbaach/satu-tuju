import type { ReactNode } from "react";

const SKELETON_ROWS = [
  "first",
  "second",
  "third",
  "fourth",
  "fifth",
  "sixth",
  "seventh",
  "eighth",
] as const;

/** The page title is real content, so it can paint while the data streams in. */
export function RouteSkeleton({
  title,
  description,
  width = "max-w-6xl",
  children,
}: {
  readonly title: string;
  readonly description?: string;
  readonly width?: string;
  readonly children: ReactNode;
}) {
  return (
    <div className={`mx-auto w-full ${width} space-y-5`} aria-busy="true">
      <div className="max-w-2xl space-y-1">
        <h1 className="text-2xl font-bold text-ink">{title}</h1>
        {description ? (
          <p className="text-sm text-ink-soft">{description}</p>
        ) : null}
      </div>
      <div className="space-y-4" aria-hidden="true">
        {children}
      </div>
    </div>
  );
}

export function SkeletonLine({ wide = false }: { readonly wide?: boolean }) {
  return (
    <span
      className={`block h-3.5 animate-pulse rounded bg-muted ${
        wide ? "w-full" : "w-1/2"
      }`}
    />
  );
}

export function SkeletonPanel({
  rows = 3,
  className = "",
}: {
  readonly rows?: number;
  readonly className?: string;
}) {
  return (
    <div className={`nb-card space-y-3 p-5 ${className}`} aria-hidden="true">
      {SKELETON_ROWS.slice(0, rows).map((key) => (
        <div key={key} className="space-y-2">
          <span className="block h-4 w-1/3 animate-pulse rounded bg-muted" />
          <span className="block h-3 w-2/3 animate-pulse rounded bg-muted" />
        </div>
      ))}
    </div>
  );
}

export function SkeletonRows({ count = 3 }: { readonly count?: number }) {
  return (
    <div className="nb-card divide-y divide-line overflow-hidden">
      {SKELETON_ROWS.slice(0, count).map((key) => (
        <div key={key} className="flex items-center gap-4 px-5 py-4">
          <div className="min-w-0 flex-1 space-y-2">
            <span className="block h-4 w-1/3 animate-pulse rounded bg-muted" />
            <span className="block h-3 w-1/4 animate-pulse rounded bg-muted" />
          </div>
          <span className="h-9 w-24 animate-pulse rounded-lg bg-muted" />
        </div>
      ))}
    </div>
  );
}
