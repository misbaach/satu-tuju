"use client";

import type { ReactNode } from "react";
import { ChevronIcon } from "../editor-icons";

export function PanelHeader({
  title,
  description,
}: {
  readonly title: string;
  readonly description?: string;
}) {
  return (
    <div className="space-y-1 border-b border-line px-4 py-4">
      <h2 className="text-base font-semibold text-ink">{title}</h2>
      {description ? (
        <p className="text-sm text-ink-soft">{description}</p>
      ) : null}
    </div>
  );
}

/** A collapsible group, open by default (the "^" sections of the design panel). */
export function PanelSection({
  title,
  children,
  defaultOpen = true,
}: {
  readonly title: string;
  readonly children: ReactNode;
  readonly defaultOpen?: boolean;
}) {
  return (
    <details open={defaultOpen} className="group border-b border-line">
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between px-4 text-sm font-semibold text-ink [&::-webkit-details-marker]:hidden">
        {title}
        <span className="text-ink-soft transition-transform group-open:rotate-180">
          <ChevronIcon />
        </span>
      </summary>
      <div className="space-y-4 px-4 pb-5">{children}</div>
    </details>
  );
}

export function FieldTitle({ children }: { readonly children: ReactNode }) {
  return (
    <span className="mb-1.5 block text-xs font-medium text-ink-soft">
      {children}
    </span>
  );
}

/** Joined toggle buttons; exactly one option is pressed. */
export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  readonly label: string;
  readonly options: readonly {
    readonly value: T;
    readonly label: ReactNode;
    readonly title: string;
  }[];
  readonly value: T;
  readonly onChange: (value: T) => void;
}) {
  return (
    <fieldset>
      <legend className="sr-only">{label}</legend>
      <div className="flex divide-x divide-line overflow-hidden rounded-lg border border-line-strong">
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            title={option.title}
            aria-label={option.title}
            aria-pressed={option.value === value}
            onClick={() => onChange(option.value)}
            className="min-h-10 flex-1 bg-surface px-2 text-sm text-ink hover:bg-muted aria-pressed:bg-ink aria-pressed:text-white"
          >
            {option.label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
