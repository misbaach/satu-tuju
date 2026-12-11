"use client";

import type { ReactNode } from "react";

/** "Kelengkapan data": how many required fields each card still misses. */

type SectionKey = "couple" | "events" | "rsvp" | "gifts" | "advanced" | "other";

interface RequiredCount {
  readonly total: number;
  readonly missing: number;
}

/** Required fields per card: how many there are, how many are still empty. */
export type RequiredCounts = Partial<Record<SectionKey, RequiredCount>>;

/** Reads the form as it is now: every aria-required field, by the card it sits in. */
export function countRequired(form: HTMLFormElement): RequiredCounts {
  const counts: Record<string, { total: number; missing: number }> = {};
  for (const field of form.querySelectorAll<
    HTMLInputElement | HTMLTextAreaElement
  >('[aria-required="true"]')) {
    const section = field.closest<HTMLElement>("[data-brief-section]")?.dataset
      .briefSection;
    if (!section) continue;
    const entry = counts[section] ?? { total: 0, missing: 0 };
    entry.total += 1;
    if (!field.value.trim()) entry.missing += 1;
    counts[section] = entry;
  }
  return counts;
}

/** The cards in order, with the anchor each row scrolls to; optional ones never block. */
const SECTIONS: readonly {
  readonly key: SectionKey;
  readonly label: string;
  readonly anchor: string;
  readonly optional: boolean;
}[] = [
  {
    key: "couple",
    label: "Mempelai",
    anchor: "section-couple-card",
    optional: false,
  },
  { key: "events", label: "Acara", anchor: "section-events", optional: false },
  { key: "rsvp", label: "RSVP", anchor: "section-rsvp", optional: false },
  { key: "gifts", label: "Hadiah", anchor: "section-gifts", optional: true },
  {
    key: "advanced",
    label: "Tampilan, galeri & ucapan",
    anchor: "section-advanced",
    optional: true,
  },
  { key: "other", label: "Lainnya", anchor: "section-other", optional: true },
];

function RequiredBadge({
  count,
  optional,
  long = false,
}: {
  readonly count: RequiredCount | undefined;
  readonly optional: boolean;
  /** "4 wajib belum terisi" on the card, "4 wajib" in the side panel. */
  readonly long?: boolean;
}) {
  if (count && count.missing > 0) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-soft px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap text-brand-ink">
        <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
        {count.missing} wajib{long ? " belum terisi" : ""}
      </span>
    );
  }
  if (optional) {
    return <span className="text-sm text-ink-soft">Opsional</span>;
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-status-ok-pale px-2.5 py-0.5 text-xs font-semibold text-success">
      <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
      Siap
    </span>
  );
}

/** A card's title, with how many required fields it still misses. */
export function CardHeader({
  title,
  count,
  children,
}: {
  readonly title: string;
  readonly count?: RequiredCount;
  readonly children?: ReactNode;
}) {
  return (
    <div className="space-y-1">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold text-ink">{title}</h2>
        {count && count.total > 0 ? (
          <RequiredBadge count={count} optional={false} long />
        ) : null}
      </div>
      {children}
    </div>
  );
}

export function CompletenessPanel({
  counts,
}: {
  readonly counts: RequiredCounts;
}) {
  const totals = Object.values(counts).reduce(
    (sum, entry) => ({
      total: sum.total + (entry?.total ?? 0),
      missing: sum.missing + (entry?.missing ?? 0),
    }),
    { total: 0, missing: 0 },
  );
  const filled = totals.total - totals.missing;
  const percent =
    totals.total > 0 ? Math.round((filled / totals.total) * 100) : 0;
  return (
    <section
      aria-labelledby="completeness-title"
      className="rounded-2xl border border-line bg-surface p-5"
    >
      <h2 id="completeness-title" className="text-lg font-bold text-ink">
        Kelengkapan data
      </h2>
      <p className="mt-1 flex justify-between gap-2 text-sm">
        <span className="text-ink-soft">Kolom wajib terisi</span>
        <span
          className="font-semibold text-ink tabular-nums"
          aria-live="polite"
        >
          {filled} dari {totals.total}
        </span>
      </p>
      <div
        role="progressbar"
        aria-label="Kolom wajib terisi"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted"
      >
        <div
          className="h-full rounded-full bg-brand transition-[width] duration-300"
          style={{ width: `${percent}%` }}
        />
      </div>
      <ul className="mt-3">
        {SECTIONS.map((section) => (
          <li key={section.key}>
            <a
              href={`#${section.anchor}`}
              className="flex min-h-11 items-center justify-between gap-2 border-t border-line text-[15px] text-ink hover:underline hover:underline-offset-4"
            >
              {section.label}
              <RequiredBadge
                count={counts[section.key]}
                optional={section.optional}
              />
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
