import Link from "next/link";
import { ROUTES } from "@/config/routes";

export default function ThemeNotFound() {
  return (
    <main className="flex min-h-dvh items-center justify-center px-6 text-center">
      <div className="max-w-sm space-y-3">
        <h1 className="text-xl font-semibold text-ink">Tema tidak ditemukan</h1>
        <p className="text-ink-soft">Tema ini mungkin sudah tidak tersedia.</p>
        <Link
          href={ROUTES.gallery}
          className="font-medium text-ink underline underline-offset-4"
        >
          Lihat semua contoh undangan
        </Link>
      </div>
    </main>
  );
}
