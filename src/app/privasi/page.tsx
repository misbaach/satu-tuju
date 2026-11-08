import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { getConsultationChatUrl } from "@/composition/catalog";
import { ROUTES } from "@/config/routes";

export const metadata: Metadata = {
  title: "Kebijakan Privasi",
  description:
    "Data apa yang disimpan Undangan Digital Kita dan siapa yang bisa mengaksesnya.",
};

export default function PrivacyPage() {
  return (
    <>
      <SiteHeader />
      <main className="page-shell py-12 sm:py-16">
        <article className="mx-auto max-w-3xl space-y-8 text-ink">
          <header className="space-y-2">
            <p className="text-xs font-semibold tracking-wider text-ink-soft uppercase">
              Kebijakan privasi
            </p>
            <h1 className="font-display text-3xl text-ink sm:text-4xl">
              Data kamu, kami jaga.
            </h1>
            <p className="text-sm text-ink-soft">
              Ringkasan ini menjelaskan data yang dipakai untuk menjalankan
              layanan undangan digital. Diperbarui 3 November 2026.
            </p>
          </header>

          <section className="space-y-2">
            <h2 className="text-lg font-semibold">Data yang kami simpan</h2>
            <ul className="list-disc space-y-1 pl-5 text-sm text-ink-soft">
              <li>Data akun: nama, email, dan peran akun.</li>
              <li>
                Data pesanan dan pembayaran: paket, nominal, status, dan bukti
                transfer.
              </li>
              <li>
                Data undangan: nama mempelai, acara, foto, dan isi yang kamu
                kirim.
              </li>
              <li>
                Data tamu: nama, nomor WhatsApp, email, grup, dan jawaban RSVP.
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-semibold">Untuk apa data dipakai</h2>
            <p className="text-sm text-ink-soft">
              Untuk membuat dan menayangkan undangan, mengirim link kepada tamu
              yang kamu daftarkan, menampilkan RSVP/ucapan, memverifikasi
              pembayaran, dan memberi bantuan saat kamu menghubungi admin.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-semibold">Siapa yang bisa mengakses</h2>
            <p className="text-sm text-ink-soft">
              Daftar tamu tidak ditampilkan di halaman undangan publik. Hanya
              akun pemilik undangan dan tim yang menangani pesanan yang dapat
              mengakses data tamu. Link personal memakai token unik untuk tamu
              yang dituju.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-semibold">
              Penyimpanan dan penghapusan
            </h2>
            <p className="text-sm text-ink-soft">
              Data disimpan di infrastruktur Supabase yang dipakai layanan ini.
              Jika kamu ingin memperbarui atau menghapus data, hubungi admin
              dari halaman akun atau WhatsApp yang tersedia di situs.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-semibold">Pertanyaan</h2>
            <p className="text-sm text-ink-soft">
              Baca juga{" "}
              <Link
                href={ROUTES.terms}
                className="text-ink underline underline-offset-4"
              >
                Syarat Layanan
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
