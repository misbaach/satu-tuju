"use client";

import { useId, useRef, useState } from "react";
import {
  FONT_STACKS,
  FONT_VARIABLE_CLASSES,
} from "@/components/invitation/fonts";
import {
  FONT_CATALOG,
  FONT_CATEGORIES,
  FONT_KEYS,
  type FontCategory,
  type FontKey,
} from "@/domain/invitation/theme";
import { SearchIcon } from "../editor-icons";

const CATEGORY_LABELS: Readonly<Record<FontCategory, string>> = {
  serif: "Serif",
  sans: "Sans Serif",
  display: "Display",
  handwriting: "Tulisan Tangan",
  monospace: "Monospace",
};

/**
 * "Tipografi" dialog: search, try your own words, filter by category. Nothing changes
 * until "Simpan", so browsing fonts never touches the invitation.
 */
export function FontPicker({
  roleLabel,
  value,
  sample,
  onSave,
}: {
  readonly roleLabel: string;
  readonly value: FontKey;
  readonly sample: string;
  readonly onSave: (font: FontKey) => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [picked, setPicked] = useState(value);
  const [query, setQuery] = useState("");
  const [previewText, setPreviewText] = useState("");
  const [category, setCategory] = useState<FontCategory | "all">("all");

  const open = () => {
    setPicked(value);
    setQuery("");
    setCategory("all");
    dialogRef.current?.showModal();
  };
  const close = () => dialogRef.current?.close();

  const needle = query.trim().toLowerCase();
  const fonts = FONT_KEYS.filter((key) => {
    const font = FONT_CATALOG[key];
    return (
      (category === "all" || font.category === category) &&
      font.name.toLowerCase().includes(needle)
    );
  });
  const titleId = useId();

  return (
    <>
      <button
        type="button"
        onClick={open}
        aria-label={`Huruf ${roleLabel}: ${FONT_CATALOG[value].name}. Ganti huruf`}
        className="flex min-h-11 w-full items-center justify-between gap-2 rounded-lg border border-line-strong bg-surface px-3 text-left text-sm text-ink hover:bg-muted"
      >
        <span style={{ fontFamily: FONT_STACKS[value] }} className="truncate">
          {FONT_CATALOG[value].name}
        </span>
        <span className="text-xs text-ink-soft">Ganti</span>
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        className={`${FONT_VARIABLE_CLASSES} m-auto w-[min(34rem,calc(100vw-2rem))] rounded-2xl border border-line bg-surface p-0 text-ink shadow-2xl backdrop:bg-ink/40`}
      >
        <div className="space-y-4 border-b border-line p-5">
          <div>
            <h2 id={titleId} className="text-base font-semibold">
              Tipografi
            </h2>
            <p className="text-sm text-ink-soft">Huruf untuk {roleLabel}</p>
          </div>
          <label className="flex min-h-11 items-center gap-2 rounded-lg border border-line-strong px-3 text-ink-soft focus-within:outline-2 focus-within:outline-ink">
            <SearchIcon />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Cari huruf, mis. Cormorant"
              aria-label="Cari huruf"
              className="w-full bg-transparent text-sm text-ink outline-none"
            />
          </label>
          <input
            value={previewText}
            onChange={(event) => setPreviewText(event.target.value)}
            placeholder="Tulis sesuatu untuk dicoba"
            aria-label="Teks contoh"
            className="min-h-11 w-full rounded-lg border border-line-strong px-3 text-sm"
          />
          <fieldset className="flex flex-wrap gap-2">
            <legend className="sr-only">Kategori huruf</legend>
            {(["all", ...FONT_CATEGORIES] as const).map((key) => (
              <button
                key={key}
                type="button"
                aria-pressed={category === key}
                onClick={() => setCategory(key)}
                className="min-h-9 rounded-full border border-line-strong px-3 text-sm aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-white"
              >
                {key === "all" ? "Semua" : CATEGORY_LABELS[key]}
              </button>
            ))}
          </fieldset>
        </div>

        <fieldset className="max-h-[45vh] space-y-2 overflow-y-auto p-5">
          <legend className="sr-only">Pilih huruf</legend>
          {fonts.length === 0 ? (
            <p className="py-6 text-center text-sm text-ink-soft">
              Tidak ada huruf yang cocok.
            </p>
          ) : null}
          {fonts.map((key) => (
            <label
              key={key}
              className="block cursor-pointer rounded-xl border border-line px-4 py-3 hover:border-line-strong has-checked:border-ink has-checked:ring-1 has-checked:ring-ink"
            >
              <input
                type="radio"
                name={titleId}
                value={key}
                checked={picked === key}
                onChange={() => setPicked(key)}
                className="sr-only"
              />
              <span className="flex items-center justify-between text-xs text-ink-soft">
                {FONT_CATALOG[key].name}
                <span>{CATEGORY_LABELS[FONT_CATALOG[key].category]}</span>
              </span>
              <span
                style={{ fontFamily: FONT_STACKS[key] }}
                className="mt-1 block truncate text-2xl leading-snug"
              >
                {previewText.trim() || sample}
              </span>
            </label>
          ))}
        </fieldset>

        <div className="flex justify-end gap-2 border-t border-line p-4">
          <button
            type="button"
            onClick={close}
            className="min-h-11 rounded-lg border border-line-strong px-4 text-sm"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={() => {
              onSave(picked);
              close();
            }}
            className="min-h-11 rounded-lg nb-press border-2 border-ink bg-brand px-4 text-sm font-semibold text-ink"
          >
            Simpan
          </button>
        </div>
      </dialog>
    </>
  );
}
