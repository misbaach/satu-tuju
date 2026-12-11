"use client";

import { useId, useRef, useState } from "react";
import { contrastRatio } from "@/domain/invitation/contrast";
import type { Palette } from "@/domain/invitation/theme";
import { useEditorTheme } from "../editor-chrome";
import { PanelSection } from "./panel-ui";

type PaletteKey = keyof Palette;

interface ColorEntry {
  readonly key: PaletteKey;
  readonly label: string;
}

interface ColorRow {
  readonly label: string;
  readonly colors: readonly [ColorEntry, ...ColorEntry[]];
  readonly hint?: string;
}

/** The six theme colours, grouped by where guests see them. */
const COLOR_GROUPS: readonly {
  readonly title: string;
  readonly rows: readonly ColorRow[];
}[] = [
  {
    title: "Latar",
    rows: [
      { label: "Halaman", colors: [{ key: "background", label: "Latar" }] },
    ],
  },
  {
    title: "Teks",
    rows: [
      { label: "Isi", colors: [{ key: "text", label: "Teks" }] },
      {
        label: "Judul & nama",
        colors: [{ key: "primary", label: "Teks" }],
        hint: "Juga dipakai untuk hitung mundur dan menu bawah.",
      },
    ],
  },
  {
    title: "Tombol",
    rows: [
      {
        label: "Tombol",
        colors: [
          { key: "button", label: "Latar" },
          { key: "buttonText", label: "Teks" },
        ],
      },
    ],
  },
  {
    title: "Aksen",
    rows: [
      {
        label: "Garis & label kecil",
        colors: [{ key: "secondary", label: "Warna" }],
      },
    ],
  },
];

const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;
const POPOVER_WIDTH = 272;

function HexColorInput({
  label,
  value,
  onChange,
}: {
  readonly label: string;
  readonly value: string;
  readonly onChange: (value: string) => void;
}) {
  // Typing passes through invalid states ("#a1"); only complete colours reach the theme.
  const [draft, setDraft] = useState(value);
  const [synced, setSynced] = useState(value);
  if (value !== synced) {
    setSynced(value);
    setDraft(value);
  }
  return (
    <div className="flex items-center gap-3">
      <input
        type="color"
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-9 w-11 cursor-pointer rounded-md border border-line-strong bg-surface p-0.5"
      />
      <span className="flex-1 text-sm text-ink">{label}</span>
      <input
        aria-label={`${label}, kode hex`}
        value={draft}
        maxLength={7}
        spellCheck={false}
        onChange={(event) => {
          setDraft(event.target.value);
          if (HEX_COLOR.test(event.target.value)) {
            onChange(event.target.value.toLowerCase());
          }
        }}
        className="h-9 w-24 rounded-md border border-line-strong px-2 font-mono text-xs uppercase"
      />
    </div>
  );
}

function ColorRowControl({
  row,
  palette,
  onChange,
}: {
  readonly row: ColorRow;
  readonly palette: Palette;
  readonly onChange: (key: PaletteKey, value: string) => void;
}) {
  const popoverId = useId();
  const popoverRef = useRef<HTMLDivElement>(null);

  // Opens beside the panel, level with the row (like a property inspector).
  const place = (button: HTMLElement) => {
    const popover = popoverRef.current;
    if (!popover) return;
    const box = button.getBoundingClientRect();
    const left = Math.min(
      box.right + 12,
      window.innerWidth - POPOVER_WIDTH - 8,
    );
    popover.style.left = `${Math.max(8, left)}px`;
    popover.style.top = `${Math.max(8, Math.min(box.top - 8, window.innerHeight - 240))}px`;
  };

  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border-2 border-line bg-surface py-1 pr-1 pl-3">
      <span className="text-sm text-ink">{row.label}</span>
      <button
        type="button"
        popoverTarget={popoverId}
        onClick={(event) => place(event.currentTarget)}
        aria-label={`Atur warna ${row.label}`}
        className="inline-flex min-h-9 items-center gap-2 rounded-full border-2 border-ink bg-surface py-1 pr-3 pl-1.5 hover:bg-brand-soft"
      >
        <span aria-hidden="true" className="flex -space-x-1.5">
          {row.colors.map(({ key }) => (
            <span
              key={key}
              style={{ backgroundColor: palette[key] }}
              className="size-6 rounded-full ring-2 ring-surface"
            />
          ))}
        </span>
        <span className="font-mono text-xs text-ink-soft uppercase">
          {palette[row.colors[0].key]}
        </span>
      </button>
      <div
        ref={popoverRef}
        id={popoverId}
        popover="auto"
        style={{ width: POPOVER_WIDTH }}
        className="fixed m-0 space-y-3 rounded-xl border border-line bg-surface p-4 text-ink shadow-xl [inset:auto]"
      >
        <div>
          <p className="text-sm font-semibold">{row.label}</p>
          <p className="text-xs text-ink-soft">Atur warna</p>
        </div>
        {row.colors.map(({ key, label }) => (
          <HexColorInput
            key={key}
            label={label}
            value={palette[key]}
            onChange={(value) => onChange(key, value)}
          />
        ))}
        {row.hint ? <p className="text-xs text-ink-soft">{row.hint}</p> : null}
      </div>
    </div>
  );
}

export function ColorTab() {
  const { theme, update } = useEditorTheme();
  const setColor = (key: PaletteKey, value: string) =>
    update({ palette: { ...theme.palette, [key]: value } });
  const contrastChecks = [
    {
      label: "Teks isi di latar",
      ratio: contrastRatio(theme.palette.text, theme.palette.background),
      min: 4.5,
    },
    {
      label: "Judul & nama di latar",
      ratio: contrastRatio(theme.palette.primary, theme.palette.background),
      min: 3,
    },
    {
      label: "Teks di tombol",
      ratio: contrastRatio(theme.palette.buttonText, theme.palette.button),
      min: 4.5,
    },
  ] as const;
  const lowContrast = contrastChecks.filter((check) => check.ratio < check.min);
  return (
    <div>
      {COLOR_GROUPS.map((group) => (
        <PanelSection key={group.title} title={group.title}>
          <div className="space-y-2">
            {group.rows.map((row) => (
              <ColorRowControl
                key={row.label}
                row={row}
                palette={theme.palette}
                onChange={setColor}
              />
            ))}
          </div>
        </PanelSection>
      ))}
      <PanelSection title="Kontras">
        <div className="space-y-2">
          <ul className="space-y-1">
            {contrastChecks.map((check) => (
              <li
                key={check.label}
                className="flex items-center justify-between gap-2 text-sm"
              >
                <span className="text-ink">{check.label}</span>
                <span
                  className={
                    check.ratio >= check.min
                      ? "font-mono text-xs text-ink-soft"
                      : "font-mono text-xs font-semibold text-danger"
                  }
                >
                  {check.ratio.toFixed(1)}:1
                </span>
              </li>
            ))}
          </ul>
          {lowContrast.length > 0 ? (
            <output className="block rounded-lg border border-danger/40 bg-danger/5 px-3 py-2 text-xs text-danger">
              Kontras rendah:{" "}
              {lowContrast.map((check) => check.label).join(", ")}. Tamu mungkin
              sulit membaca; pilih warna yang lebih gelap atau terang.
            </output>
          ) : (
            <p className="text-xs text-ink-soft">
              Warna teks cukup kontras untuk dibaca tamu.
            </p>
          )}
        </div>
      </PanelSection>
    </div>
  );
}
