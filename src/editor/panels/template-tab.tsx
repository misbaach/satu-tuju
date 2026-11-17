"use client";

import { MiniCover } from "@/components/catalog/mini-cover";
import type { Theme } from "@/domain/invitation/theme";
import { useEditorChrome, useEditorTheme } from "../editor-chrome";
import { CheckIcon } from "../editor-icons";
import { FieldTitle, Segmented } from "./panel-ui";

const DECOR_OPTIONS = [
  { value: "none", label: "Tanpa", title: "Tanpa ornamen" },
  {
    value: "javanese",
    label: "Jawa",
    title: "Ornamen Jawa (gunungan & batik)",
  },
  { value: "floral", label: "Bunga", title: "Ornamen bunga" },
  {
    value: "safir",
    label: "Safir",
    title: "Navy, bunga biru & amplop segel emas",
  },
] as const;

/** A template is "in use" while its colours, fonts and ornaments are unchanged. */
function looksLike(current: Theme, template: Theme): boolean {
  const look = ({ palette, fonts, decor }: Theme) =>
    JSON.stringify({ palette, fonts, decor });
  return look(current) === look(template);
}

/** Swaps the look (colours, fonts, ornaments, opening); the content stays. */
export function TemplateTab() {
  const { templates } = useEditorChrome();
  const { theme, update } = useEditorTheme();
  return (
    <div className="space-y-5">
      <p className="text-sm text-ink-soft">
        Mengganti template mengubah warna, huruf, dan ornamen. Isi undangan
        tetap.
      </p>
      <ul className="grid grid-cols-2 gap-3">
        {templates.map((template) => {
          const isActive = looksLike(theme, template.theme);
          return (
            <li key={template.code}>
              <button
                type="button"
                aria-pressed={isActive}
                onClick={() => update(template.theme)}
                className="group block w-full overflow-hidden rounded-xl border border-line text-left hover:border-line-strong aria-pressed:border-ink aria-pressed:ring-1 aria-pressed:ring-ink"
              >
                <MiniCover
                  theme={template.theme}
                  title={template.coverTitle}
                  className="aspect-[3/4]"
                />
                <span className="flex min-h-10 items-center justify-between gap-1 border-t border-line bg-surface px-3 text-sm text-ink">
                  {template.name}
                  {isActive ? <CheckIcon /> : null}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <div>
        <FieldTitle>Ornamen</FieldTitle>
        <Segmented
          label="Ornamen"
          options={DECOR_OPTIONS}
          value={theme.decor}
          onChange={(decor) => update({ decor })}
        />
      </div>
    </div>
  );
}
