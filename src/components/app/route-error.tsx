"use client";

import Link from "next/link";
import { useEffect } from "react";
import { BUTTON_CLASSES } from "@/components/ui/button-styles";
import { reportClientError } from "./error-reporter";

/** Branded fallback shared by the route-level error boundaries. */
export function RouteError({
  error,
  reset,
  title,
  description,
  primaryHref,
  primaryLabel,
  secondaryHref = "/",
  secondaryLabel = "Kembali ke beranda",
}: {
  readonly error: Error & { readonly digest?: string };
  readonly reset: () => void;
  readonly title: string;
  readonly description: string;
  readonly primaryHref: string;
  readonly primaryLabel: string;
  readonly secondaryHref?: string;
  readonly secondaryLabel?: string;
}) {
  useEffect(() => {
    console.error(error);
    reportClientError(error);
  }, [error]);

  return (
    <main className="flex min-h-dvh items-center justify-center bg-paper px-4 py-10">
      <section className="w-full max-w-md space-y-4 nb-card p-6 text-center">
        <div className="space-y-1">
          <h1 className="text-xl font-semibold text-ink">{title}</h1>
          <p className="text-sm text-ink-soft">{description}</p>
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          <button
            type="button"
            onClick={reset}
            className={BUTTON_CLASSES.primary}
          >
            Coba lagi
          </button>
          <Link href={primaryHref} className={BUTTON_CLASSES.secondary}>
            {primaryLabel}
          </Link>
        </div>
        <Link
          href={secondaryHref}
          className="inline-flex min-h-11 items-center text-sm font-medium text-ink underline underline-offset-4"
        >
          {secondaryLabel}
        </Link>
        {error.digest ? (
          <p className="text-xs text-ink-soft">
            Kode kesalahan: <code>{error.digest}</code>
          </p>
        ) : null}
      </section>
    </main>
  );
}
