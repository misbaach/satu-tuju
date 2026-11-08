import Link from "next/link";
import { BUTTON_CLASSES } from "@/components/ui/button-styles";
import { ROUTES } from "@/config/routes";

export default function AdminNotFound() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-paper px-4 py-10">
      <section className="w-full max-w-md space-y-4 nb-card p-6 text-center">
        <h1 className="text-xl font-semibold text-ink">
          Halaman admin tidak ditemukan
        </h1>
        <p className="text-sm text-ink-soft">
          Data yang kamu cari sudah tidak ada, sudah dihapus, atau bukan bagian
          dari konsol ini.
        </p>
        <div className="flex flex-wrap justify-center gap-2">
          <Link href={ROUTES.admin} className={BUTTON_CLASSES.primary}>
            Kembali ke Ringkasan
          </Link>
          <Link
            href={ROUTES.adminInvitations}
            className={BUTTON_CLASSES.secondary}
          >
            Lihat Undangan
          </Link>
        </div>
      </section>
    </main>
  );
}
