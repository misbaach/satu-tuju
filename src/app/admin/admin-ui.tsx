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
    <div className="mb-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <div className="min-w-0 space-y-0.5">
        {eyebrow ? (
          <p className="text-xs font-semibold tracking-wider text-ink-soft uppercase">
            {eyebrow}
          </p>
        ) : null}
        <h1 className="text-2xl font-bold text-ink">{title}</h1>
        {description ? (
          <p className="text-sm text-ink-soft">{description}</p>
        ) : null}
      </div>
      {actions ? (
        <div className="flex flex-wrap items-center gap-2">{actions}</div>
      ) : null}
    </div>
  );
}

/** A titled panel; `flush` drops the padding for tables that run edge to edge. */
export function Panel({
  title,
  actions,
  children,
  flush = false,
  className = "",
}: {
  readonly title?: ReactNode;
  readonly actions?: ReactNode;
  readonly children: ReactNode;
  readonly flush?: boolean;
  readonly className?: string;
}) {
  return (
    <section className={`nb-card overflow-hidden ${className}`}>
      {title ? (
        <div className="flex min-h-12 items-center justify-between gap-3 border-b-2 border-ink bg-paper px-4 py-2">
          <h2 className="text-sm font-bold text-ink">{title}</h2>
          {actions}
        </div>
      ) : null}
      <div className={flush ? "" : "p-4"}>{children}</div>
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
  readonly tone?: "plain" | "gold";
}) {
  return (
    <div
      className={`nb-card px-4 py-3 ${tone === "gold" ? "bg-gold-soft" : ""}`}
    >
      <p className="text-sm text-ink-soft">{label}</p>
      <p className="mt-1 text-2xl font-bold text-ink tabular-nums">{value}</p>
      {hint ? <p className="mt-0.5 text-xs text-ink-soft">{hint}</p> : null}
    </div>
  );
}
