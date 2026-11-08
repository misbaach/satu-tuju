"use client";

import { RouteError } from "@/components/app/route-error";

export default function AdminError({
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
      title="Konsol admin gagal dimuat"
      description="Data terbaru belum bisa diambil. Coba lagi; aksi sebelumnya tidak otomatis diulang."
      primaryHref="/admin"
      primaryLabel="Kembali ke Ringkasan"
      secondaryHref="/"
    />
  );
}
