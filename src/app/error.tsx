"use client";

import { RouteError } from "@/components/app/route-error";

export default function GlobalError({
  error,
  reset,
}: {
  readonly error: Error & { readonly digest?: string };
  readonly reset: () => void;
}) {
  return (
    <RouteError
      error={error}
      reset={reset}
      title="Halaman gagal dimuat"
      description="Ada kendala saat mengambil data. Coba lagi; jika tetap gagal, kembali ke beranda."
      primaryHref="/"
      primaryLabel="Kembali ke beranda"
      secondaryHref="/masuk"
      secondaryLabel="Masuk ke akun"
    />
  );
}
