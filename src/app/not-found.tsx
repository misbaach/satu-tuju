import Link from "next/link";
import { BUTTON_CLASSES } from "@/components/ui/button-styles";
import { ROUTES } from "@/config/routes";

/** Any unknown URL: say so in Indonesian and offer the two useful ways on. */
export default function NotFound() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-paper px-4">
      <div className="nb-card w-full max-w-md space-y-4 p-6 text-center">
        <p className="font-display text-5xl text-ink">404</p>
        <div className="space-y-1">
          <h1 className="text-xl font-bold text-ink">
            Halaman tidak ditemukan
          </h1>
          <p className="text-ink-soft">
            Link mungkin salah ketik atau undangannya sudah tidak tersedia.
          </p>
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          <Link href={ROUTES.home} className={BUTTON_CLASSES.primary}>
            Ke beranda
          </Link>
          <Link href={ROUTES.gallery} className={BUTTON_CLASSES.secondary}>
            Lihat contoh undangan
          </Link>
        </div>
      </div>
    </main>
  );
}
