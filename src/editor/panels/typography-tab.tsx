"use client";

import {
  FONT_STACKS,
  FONT_VARIABLE_CLASSES,
} from "@/components/invitation/fonts";
import {
  FONT_CATALOG,
  FONT_WEIGHT_VALUES,
  type FontRole,
  type FontWeight,
  type LetterCase,
  supportedWeight,
  TEXT_SCALE,
  type TextStyle,
} from "@/domain/invitation/theme";
import { useEditorTheme } from "../editor-chrome";
import { ResetIcon } from "../editor-icons";
import { FontPicker } from "./font-picker";
import { FieldTitle, PanelSection, Segmented } from "./panel-ui";

const ROLES: readonly {
  readonly role: FontRole;
  readonly title: string;
  readonly sample: string;
}[] = [
  { role: "heading", title: "Judul", sample: "Hari Bahagia Kami" },
  { role: "accent", title: "Nama mempelai", sample: "Andi & Ani" },
  {
    role: "body",
    title: "Teks isi",
    sample: "Dengan memohon rahmat dan ridho-Nya",
  },
];

const WEIGHT_LABELS: Readonly<Record<FontWeight, string>> = {
  regular: "Regular",
  medium: "Medium",
  semibold: "Semibold",
  bold: "Bold",
};

const CASE_OPTIONS: readonly {
  readonly value: LetterCase;
  readonly label: string;
  readonly title: string;
}[] = [
  { value: "none", label: "Ø", title: "Seperti diketik" },
  { value: "capitalize", label: "Ag", title: "Kapital Tiap Kata" },
  { value: "uppercase", label: "AG", title: "HURUF BESAR SEMUA" },
  { value: "lowercase", label: "ag", title: "huruf kecil semua" },
];

export function TypographyTab() {
  const { theme, update } = useEditorTheme();

  const setStyle = (role: FontRole, patch: Partial<TextStyle>) =>
    update({
      textStyles: {
        ...theme.textStyles,
        [role]: { ...theme.textStyles[role], ...patch },
      },
    });

  return (
    <div className={FONT_VARIABLE_CLASSES}>
      {ROLES.map(({ role, title, sample }, index) => {
        const font = theme.fonts[role];
        const style = theme.textStyles[role];
        const weight = supportedWeight(font, style.weight);
        const weights = FONT_CATALOG[font].weights;
        return (
          <PanelSection key={role} title={title} defaultOpen={index === 0}>
            <div
              style={{
                fontFamily: FONT_STACKS[font],
                fontWeight: FONT_WEIGHT_VALUES[weight],
                textTransform: style.letterCase,
                fontSize: `${1.5 * style.scale}rem`,
              }}
              className="flex min-h-24 items-center justify-center rounded-xl border border-line bg-muted px-4 py-5 text-center text-2xl leading-snug text-ink"
            >
              {sample}
            </div>
            <div>
              <FieldTitle>Huruf</FieldTitle>
              <FontPicker
                roleLabel={title.toLowerCase()}
                value={font}
                sample={sample}
                onSave={(next) => {
                  // A weight the new font lacks would be faked by the browser.
                  update({
                    fonts: { ...theme.fonts, [role]: next },
                    textStyles: {
                      ...theme.textStyles,
                      [role]: {
                        ...style,
                        weight: supportedWeight(next, style.weight),
                      },
                    },
                  });
                }}
              />
            </div>
            <label className="block">
              <FieldTitle>Ketebalan</FieldTitle>
              <select
                value={weight}
                disabled={weights.length === 1}
                onChange={(event) =>
                  setStyle(role, { weight: event.target.value as FontWeight })
                }
                className="min-h-11 w-full rounded-lg border border-line-strong bg-surface px-3 text-sm text-ink disabled:opacity-60"
              >
                {weights.map((option) => (
                  <option key={option} value={option}>
                    {WEIGHT_LABELS[option]}
                  </option>
                ))}
              </select>
            </label>
            <div>
              <FieldTitle>Ukuran</FieldTitle>
              <div className="flex items-center gap-3">
                <span aria-hidden="true" className="text-xs text-ink-soft">
                  A
                </span>
                <input
                  type="range"
                  aria-label={`Ukuran ${title.toLowerCase()}`}
                  min={TEXT_SCALE.min}
                  max={TEXT_SCALE.max}
                  step={TEXT_SCALE.step}
                  value={style.scale}
                  onChange={(event) =>
                    setStyle(role, { scale: Number(event.target.value) })
                  }
                  className="h-2 flex-1 cursor-pointer accent-ink"
                />
                <span aria-hidden="true" className="text-lg text-ink-soft">
                  A
                </span>
                <button
                  type="button"
                  aria-label={`Kembalikan ukuran ${title.toLowerCase()}`}
                  title="Ukuran semula"
                  disabled={style.scale === 1}
                  onClick={() => setStyle(role, { scale: 1 })}
                  className="inline-flex size-9 items-center justify-center rounded-full border border-line-strong text-ink hover:bg-muted disabled:opacity-40"
                >
                  <ResetIcon />
                </button>
              </div>
              <p className="mt-1 text-xs text-ink-soft tabular-nums">
                {Math.round(style.scale * 100)}%
              </p>
            </div>
            <div>
              <FieldTitle>Kapitalisasi</FieldTitle>
              <Segmented
                label={`Kapitalisasi ${title.toLowerCase()}`}
                options={CASE_OPTIONS}
                value={style.letterCase}
                onChange={(letterCase) => setStyle(role, { letterCase })}
              />
            </div>
          </PanelSection>
        );
      })}
    </div>
  );
}
