import Link from "next/link";
import { BUTTON_CLASSES } from "@/components/ui/button-styles";
import { ROUTES } from "@/config/routes";

export default function CustomerNotFound() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-paper px-4 py-10">
      <section className="w-full max-w-md space-y-4 nb-card p-6 text-center">
        <h1 className="text-xl font-semibold text-ink">
          Halaman akun tidak ditemukan
        </h1>
        <p className="text-sm text-ink-soft">
          Pesanan atau undangan ini tidak ada, sudah dihapus, atau bukan milik
          akunmu.
        </p>
        <div className="flex flex-wrap justify-center gap-2">
          <Link href={ROUTES.customer} className={BUTTON_CLASSES.primary}>
            Kembali ke Pesanan saya
          </Link>
          <Link href={ROUTES.packages} className={BUTTON_CLASSES.secondary}>
            Lihat Paket
          </Link>
        </div>
      </section>
    </main>
  );
}
