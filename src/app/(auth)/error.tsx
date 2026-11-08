"use client";

import { RouteError } from "@/components/app/route-error";

export default function AuthError({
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
      title="Halaman masuk gagal dimuat"
      description="Ada kendala saat memuat halaman autentikasi. Coba lagi."
      primaryHref="/masuk"
      primaryLabel="Kembali ke Masuk"
      secondaryHref="/"
    />
  );
}
