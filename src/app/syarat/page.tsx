import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { getConsultationChatUrl } from "@/composition/catalog";
import { ROUTES } from "@/config/routes";

export const metadata: Metadata = {
  title: "Syarat Layanan",
  description:
    "Ketentuan penggunaan layanan undangan digital Undangan Digital Kita.",
};

export default function TermsPage() {
  return (
    <>
      <SiteHeader />
      <main className="page-shell py-12 sm:py-16">
        <article className="mx-auto max-w-3xl space-y-8 text-ink">
          <header className="space-y-2">
            <p className="text-xs font-semibold tracking-wider text-ink-soft uppercase">
              Syarat layanan
            </p>
            <h1 className="font-display text-3xl text-ink sm:text-4xl">
              Aturan main yang jelas.
            </h1>
            <p className="text-sm text-ink-soft">
              Ringkasan ketentuan penggunaan layanan. Diperbarui 3 November
              2026.
            </p>
          </header>

          <section className="space-y-2">
            <h2 className="text-lg font-semibold">Layanan</h2>
            <p className="text-sm text-ink-soft">
              Undangan Digital Kita membantu membuat, menayangkan, dan mengirim
              undangan pernikahan digital. Tampilan undangan disusun oleh tim
              berdasarkan data dan daftar tamu yang kamu kirim.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-semibold">Akun dan data</h2>
            <ul className="list-disc space-y-1 pl-5 text-sm text-ink-soft">
              <li>
                Kamu bertanggung jawab menjaga keamanan akun dan password.
              </li>
              <li>
                Pastikan data mempelai, acara, dan tamu yang dikirim sudah
                benar.
              </li>
              <li>
                Jangan mengunggah konten yang melanggar hukum atau hak orang
                lain.
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-semibold">Pesanan dan pembayaran</h2>
            <p className="text-sm text-ink-soft">
              Pesanan dicatat setelah dikonfirmasi. Pembayaran diverifikasi
              manual oleh admin; undangan diproses setelah pembayaran
              terverifikasi. Add-on dan kuota kirim mengikuti paket yang
              dipilih.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-semibold">Revisi dan publikasi</h2>
            <p className="text-sm text-ink-soft">
              Perubahan data atau tampilan dibantu tim lewat admin. Setelah
              undangan tayang, perubahan dilakukan tim agar tampilan dan link
              tamu tetap konsisten.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-semibold">Pertanyaan</h2>
            <p className="text-sm text-ink-soft">
              Baca juga{" "}
              <Link
                href={ROUTES.privacy}
                className="text-ink underline underline-offset-4"
              >
                Kebijakan Privasi
              </Link>{" "}
              atau kembali ke{" "}
              <Link
                href={ROUTES.home}
                className="text-ink underline underline-offset-4"
              >
                beranda
              </Link>
              .
            </p>
          </section>
        </article>
      </main>
      <SiteFooter helpUrl={getConsultationChatUrl()} />
    </>
  );
}
