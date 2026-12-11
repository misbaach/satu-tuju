import type { Metadata } from "next";
import type { ReactNode } from "react";
import { PREVIEW_GUEST_NAME_PLACEHOLDER } from "@/application/catalog/theme-catalog-service";
import { CoverPreview } from "@/components/catalog/cover-preview";
import { ThemeGallery } from "@/components/catalog/theme-gallery";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { PUBLIC_ASSET_BASE_URL } from "@/composition/assets";
import {
  getConsultationChatUrl,
  listGalleryThemes,
} from "@/composition/catalog";

export const metadata: Metadata = {
  title: "Contoh Undangan",
  description:
    "Lihat contoh undangan digital siap pakai dan coba tampilkan nama tamu kamu sendiri.",
};

const STEPS = [
  {
    title: "Buka contohnya",
    body: "Persis seperti yang nanti dibuka tamu di HP.",
  },
  {
    title: "Coba nama tamu",
    body: "Ketik nama siapa saja dan lihat sapaannya di undangan.",
  },
  {
    title: "Pesan temanya",
    body: "Pesan langsung, atau tanya admin dulu lewat WhatsApp.",
  },
] as const;

export default async function GalleryPage() {
  const themes = await listGalleryThemes();
  // Each card shows the theme's real cover, rendered here so the gallery stays light.
  const previews: Record<string, ReactNode> = {};
  for (const theme of themes) {
    if (!theme.cover) continue;
    previews[theme.code] = (
      <CoverPreview
        variant="card"
        theme={theme.theme}
        cover={theme.cover}
        context={{
          assetBaseUrl: PUBLIC_ASSET_BASE_URL,
          guestName: PREVIEW_GUEST_NAME_PLACEHOLDER,
        }}
      />
    );
  }

  return (
    <>
      <SiteHeader />
      <main className="page-shell space-y-10 py-12 sm:py-16">
        <div className="space-y-6">
          <div className="space-y-3">
            <h1 className="font-display text-[32px] leading-tight text-ink sm:text-[44px]">
              Contoh Undangan
            </h1>
            <p className="max-w-xl text-ink-soft">
              Pilih tema, lalu buka contohnya. Kamu bisa mencoba nama tamu
              sendiri dan membandingkan versi Standard dengan Full Motion
              sebelum memesan.
            </p>
          </div>
          <ol className="grid gap-3 sm:grid-cols-3">
            {STEPS.map((step, index) => (
              <li
                key={step.title}
                className="flex gap-3 rounded-xl border-2 border-ink bg-surface p-4"
              >
                <span
                  aria-hidden="true"
                  className="grid size-8 shrink-0 place-items-center rounded-full border-2 border-ink bg-brand text-sm font-bold text-ink"
                >
                  {index + 1}
                </span>
                <span>
                  <span className="block font-semibold text-ink">
                    {step.title}
                  </span>
                  <span className="block text-sm text-ink-soft">
                    {step.body}
                  </span>
                </span>
              </li>
            ))}
          </ol>
        </div>
        {themes.length > 0 ? (
          <ThemeGallery themes={themes} previews={previews} />
        ) : (
          <p className="text-ink-soft">Belum ada contoh undangan.</p>
        )}
      </main>
      <SiteFooter helpUrl={getConsultationChatUrl()} />
    </>
  );
}
