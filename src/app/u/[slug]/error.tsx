"use client";

import { useEffect } from "react";
import { reportClientError } from "@/components/app/error-reporter";

export default function InvitationError({
  error,
  reset,
}: {
  readonly error: Error & { digest?: string };
  readonly reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
    reportClientError(error);
  }, [error]);

  return (
    <main className="flex min-h-dvh items-center justify-center bg-paper px-6 text-center">
      <div className="max-w-sm space-y-4">
        <h1 className="text-xl font-semibold text-ink">
          Undangan sedang tidak bisa dibuka
        </h1>
        <p className="text-ink-soft">
          Koneksi sedang bermasalah. Silakan coba beberapa saat lagi.
        </p>
        <button
          type="button"
          onClick={reset}
          className="min-h-11 rounded-lg nb-press border-2 border-ink bg-brand px-6 font-semibold text-ink"
        >
          Coba lagi
        </button>
      </div>
    </main>
  );
}
