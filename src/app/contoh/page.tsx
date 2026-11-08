import type { Metadata } from "next";
import { ThemeGallery } from "@/components/catalog/theme-gallery";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import {
  getConsultationChatUrl,
  listGalleryThemes,
} from "@/composition/catalog";

export const metadata: Metadata = {
  title: "Contoh Undangan",
  description:
    "Lihat contoh undangan digital siap pakai dan coba tampilkan nama tamu kamu sendiri.",
};

export default async function GalleryPage() {
  const themes = await listGalleryThemes();
  return (
    <>
      <SiteHeader />
      <main className="page-shell space-y-10 py-12 sm:py-16">
        <div className="space-y-3">
          <h1 className="font-display text-[32px] leading-tight text-ink sm:text-[44px]">
            Contoh Undangan
          </h1>
          <p className="max-w-xl text-ink-soft">
            Buka contoh di bawah, persis seperti yang nanti diterima tamu. Kamu
            juga bisa mencoba menampilkan nama tamu sendiri.
          </p>
        </div>
        {themes.length > 0 ? (
          <ThemeGallery themes={themes} />
        ) : (
          <p className="text-ink-soft">Belum ada contoh undangan.</p>
        )}
      </main>
      <SiteFooter helpUrl={getConsultationChatUrl()} />
    </>
  );
}
