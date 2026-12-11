"use client";

import type { ReactNode } from "react";
import { useEditorChrome, useEditorTheme } from "../editor-chrome";
import { PanelSection } from "./panel-ui";
import { TemplateTab } from "./template-tab";

function Choice({
  name,
  checked,
  onChange,
  title,
  children,
  disabled = false,
}: {
  readonly name: string;
  readonly checked: boolean;
  readonly onChange: () => void;
  readonly title: string;
  readonly children: ReactNode;
  readonly disabled?: boolean;
}) {
  return (
    <label className="block cursor-pointer rounded-lg border-2 border-line px-4 py-3 hover:border-ink has-checked:border-ink has-checked:bg-brand-soft has-disabled:cursor-not-allowed has-disabled:opacity-60 has-disabled:hover:border-line">
      <span className="flex items-center gap-2 text-sm font-medium text-ink">
        <input
          type="radio"
          name={name}
          checked={checked}
          onChange={onChange}
          disabled={disabled}
          className="accent-ink"
        />
        {title}
      </span>
      <span className="mt-1 block pl-6 text-sm text-ink-soft">{children}</span>
    </label>
  );
}

/** "Tampilan": the overall look (template, ornaments), the opening screen and the menu. */
export function AppearanceTab() {
  const { theme, update } = useEditorTheme();
  const { entitlements } = useEditorChrome();
  return (
    <div className="text-ink">
      <PanelSection title="Template">
        <TemplateTab />
      </PanelSection>
      <PanelSection title="Motion">
        <fieldset className="space-y-2">
          <legend className="sr-only">Motion</legend>
          <Choice
            name="motion"
            checked={theme.motion === "standard"}
            onChange={() => update({ motion: "standard" })}
            title="Standard Motion"
          >
            Tampilan tenang tanpa animasi. Efek layar pembuka tetap bisa
            dipakai.
          </Choice>
          <Choice
            name="motion"
            checked={theme.motion === "full"}
            onChange={() => update({ motion: "full" })}
            title="Full Motion"
            disabled={!entitlements.fullMotion && theme.motion !== "full"}
          >
            Bagian muncul bergantian saat di-scroll, foto sampul bergerak pelan,
            ornamen bergoyang, dan layar pembuka terangkat seperti tirai.
            {entitlements.fullMotion ? null : " Hanya untuk paket Full Motion."}
          </Choice>
        </fieldset>
        <p className="text-xs text-ink-soft">
          Animasi di pratinjau editor hanya sebagian; lihat hasil lengkapnya di
          link undangan.
        </p>
      </PanelSection>
      <PanelSection title="Layar pembuka">
        <fieldset className="space-y-2">
          <legend className="sr-only">Layar pembuka</legend>
          <Choice
            name="opening"
            checked={theme.opening === "gate"}
            onChange={() => update({ opening: "gate" })}
            title="Tombol Buka Undangan"
          >
            Tamu melihat namanya, lalu menekan tombol untuk membuka. Musik mulai
            diputar saat itu.
          </Choice>
          <Choice
            name="opening"
            checked={theme.opening === "none"}
            onChange={() => update({ opening: "none" })}
            title="Langsung tampil"
          >
            Undangan langsung terbuka di bagian sampul.
          </Choice>
        </fieldset>
        <p className="text-xs text-ink-soft">
          Layar pembuka tampil di link undangan, tidak di pratinjau editor.
        </p>
      </PanelSection>
      <PanelSection title="Menu bawah">
        <label className="flex cursor-pointer items-start justify-between gap-4">
          <span className="text-sm text-ink-soft">
            Menu tetap di bawah layar agar tamu bisa melompat ke mempelai,
            acara, dan bagian lain.
          </span>
          <input
            type="checkbox"
            checked={theme.navigation}
            onChange={(event) => update({ navigation: event.target.checked })}
            aria-label="Tampilkan menu bawah"
            className="mt-1 size-5 shrink-0 accent-ink"
          />
        </label>
      </PanelSection>
    </div>
  );
}
