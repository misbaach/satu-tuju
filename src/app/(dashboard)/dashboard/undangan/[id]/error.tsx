"use client";

import { RouteError } from "@/components/app/route-error";

export default function InvitationWorkspaceError({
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
      title="Workspace undangan gagal dimuat"
      description="Data undangan belum bisa diambil. Coba lagi atau kembali ke antrean undangan."
      primaryHref="/admin/undangan"
      primaryLabel="Kembali ke Antrean Undangan"
      secondaryHref="/admin"
      secondaryLabel="Kembali ke Ringkasan"
    />
  );
}
