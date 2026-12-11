import type { ReactNode } from "react";

/** Title row of every admin page: title, one line of context, actions on the right. */
export function AdminPageHeader({
  title,
  description,
  eyebrow,
  actions,
}: {
  readonly title: ReactNode;
  readonly description?: ReactNode;
  readonly eyebrow?: ReactNode;
  readonly actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
      <div className="min-w-0 space-y-1">
        {eyebrow ? (
          <p className="font-mono text-xs tracking-wider text-ink-soft uppercase">
            {eyebrow}
          </p>
        ) : null}
        <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
          {title}
        </h1>
        {description ? (
          <p className="text-[15px] text-ink-soft">{description}</p>
        ) : null}
      </div>
      {actions ? (
        <div className="flex flex-wrap items-center gap-2">{actions}</div>
      ) : null}
    </div>
  );
}

/** A titled card; `flush` drops the body padding for lists that run edge to edge. */
export function Panel({
  title,
  description,
  actions,
  children,
  flush = false,
  className = "",
}: {
  readonly title?: ReactNode;
  readonly description?: ReactNode;
  readonly actions?: ReactNode;
  readonly children: ReactNode;
  readonly flush?: boolean;
  readonly className?: string;
}) {
  return (
    <section
      className={`overflow-hidden rounded-2xl border border-line bg-surface ${className}`}
    >
      {title ? (
        <div
          className={`flex flex-wrap items-start justify-between gap-x-3 gap-y-1 px-5 pt-5 ${flush ? "border-b border-line pb-4" : "pb-1"}`}
        >
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-ink">{title}</h2>
            {description ? (
              <p className="mt-0.5 text-sm text-ink-soft">{description}</p>
            ) : null}
          </div>
          {actions}
        </div>
      ) : null}
      <div className={flush ? "" : "px-5 pt-3 pb-5"}>{children}</div>
    </section>
  );
}

/** Label/value pair in a compact definition list. */
export function Fact({
  label,
  children,
}: {
  readonly label: string;
  readonly children: ReactNode;
}) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-1.5 text-sm">
      <dt className="text-ink-soft">{label}</dt>
      <dd className="text-right font-medium text-ink">{children}</dd>
    </div>
  );
}

/** One number of the overview row. */
export function Metric({
  label,
  value,
  hint,
  tone = "plain",
}: {
  readonly label: string;
  readonly value: ReactNode;
  readonly hint?: ReactNode;
  readonly tone?: "plain" | "brand";
}) {
  return (
    <div
      className={`rounded-2xl border px-5 py-4 ${tone === "brand" ? "border-brand/70 bg-brand-soft" : "border-line bg-surface"}`}
    >
      <p className="text-sm text-ink-soft">{label}</p>
      <p className="mt-1 text-3xl font-bold tracking-tight text-ink tabular-nums">
        {value}
      </p>
      {hint ? <p className="mt-1 text-sm text-ink-soft">{hint}</p> : null}
    </div>
  );
}

/** Underlined text link used in panel headers ("Lihat semua"). */
export const PANEL_LINK =
  "inline-flex min-h-9 items-center text-sm font-medium text-ink underline underline-offset-4";
