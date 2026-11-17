"use client";

import { type ReactNode, useMemo, useState } from "react";
import type { ThemeSummary } from "@/application/catalog/theme-catalog-service";
import { SearchIcon } from "@/components/ui/icons";
import { ThemeCard } from "./theme-card";

const FILTERS = [
  { key: "all", label: "Semua" },
  { key: "photos", label: "Foto" },
  { key: "countdown", label: "Countdown" },
  { key: "video", label: "Video" },
  { key: "guestResponses", label: "RSVP & ucapan" },
] as const;

type FilterKey = (typeof FILTERS)[number]["key"];

/** Filters and search only help once there are more themes than fit on one screen. */
const FILTERS_FROM = 7;

function matchesFilter(theme: ThemeSummary, filter: FilterKey): boolean {
  return filter === "all" || theme.features[filter];
}

/** Visual catalogue with the filters people already expect from a gallery. */
export function ThemeGallery({
  themes,
  previews = {},
}: {
  readonly themes: readonly ThemeSummary[];
  /** Each theme's cover in a phone frame, rendered on the server, by theme code. */
  readonly previews?: Readonly<Record<string, ReactNode>>;
}) {
  const [filter, setFilter] = useState<FilterKey>("all");
  const [search, setSearch] = useState("");
  const term = search.trim().toLowerCase();

  const shown = useMemo(
    () =>
      themes.filter((theme) => {
        if (!matchesFilter(theme, filter)) return false;
        if (!term) return true;
        return (
          theme.name.toLowerCase().includes(term) ||
          theme.coverTitle.toLowerCase().includes(term)
        );
      }),
    [themes, filter, term],
  );

  const reset = () => {
    setFilter("all");
    setSearch("");
  };

  const cards = (
    <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {shown.map((theme) => (
        <ThemeCard
          key={theme.code}
          theme={theme}
          preview={previews[theme.code]}
        />
      ))}
    </ul>
  );

  if (themes.length < FILTERS_FROM) {
    return cards;
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <fieldset className="m-0 flex flex-wrap gap-2 border-0 p-0">
          <legend className="sr-only">Filter tema</legend>
          {FILTERS.map((option) => (
            <button
              key={option.key}
              type="button"
              onClick={() => setFilter(option.key)}
              aria-pressed={filter === option.key}
              className="inline-flex min-h-11 items-center rounded-full border-2 border-ink bg-surface px-4 text-sm font-medium text-ink transition-colors duration-150 hover:bg-muted aria-pressed:bg-ink aria-pressed:text-white"
            >
              {option.label}
            </button>
          ))}
        </fieldset>
        <label className="flex min-h-11 w-full items-center gap-2 rounded-lg border-2 border-ink bg-surface px-3 text-ink-soft focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ink lg:w-72">
          <SearchIcon />
          <span className="sr-only">Cari tema</span>
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Cari nama tema"
            className="min-h-11 w-full bg-transparent text-sm text-ink outline-none"
          />
        </label>
      </div>

      <p aria-live="polite" className="text-sm text-ink-soft">
        {shown.length} tema
        {filter === "all" && !term ? " siap dipakai" : " cocok"}
      </p>

      {shown.length > 0 ? (
        cards
      ) : (
        <div className="nb-card space-y-3 p-8 text-center">
          <p className="font-semibold text-ink">Tidak ada tema yang cocok.</p>
          <p className="text-sm text-ink-soft">
            Coba kata kunci lain atau tampilkan semua tema.
          </p>
          <button
            type="button"
            onClick={reset}
            className="inline-flex min-h-11 items-center rounded-lg border-2 border-ink bg-surface px-4 text-sm font-semibold text-ink hover:bg-muted"
          >
            Tampilkan semua tema
          </button>
        </div>
      )}
    </div>
  );
}
