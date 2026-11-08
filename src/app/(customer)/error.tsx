"use client";

import { RouteError } from "@/components/app/route-error";

export default function CustomerError({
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
      title="Halaman akun gagal dimuat"
      description="Data akunmu belum bisa diambil. Coba lagi sebentar; tidak ada perubahan yang hilang."
      primaryHref="/akun"
      primaryLabel="Kembali ke Pesanan saya"
      secondaryHref="/"
    />
  );
}
