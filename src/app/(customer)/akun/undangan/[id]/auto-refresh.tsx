"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

const TIME = new Intl.DateTimeFormat("id-ID", {
  hour: "2-digit",
  minute: "2-digit",
});

/** Keeps the page current while the team works, with a visible pause control. */
export function AutoRefresh({ seconds = 10 }: { readonly seconds?: number }) {
  const router = useRouter();
  const [enabled, setEnabled] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  useEffect(() => {
    if (!enabled) return;
    const tick = () => {
      if (document.visibilityState !== "visible") return;
      router.refresh();
      setLastUpdated(new Date());
    };
    const timer = window.setInterval(tick, seconds * 1000);
    return () => window.clearInterval(timer);
  }, [enabled, router, seconds]);

  return (
    <output
      aria-live="polite"
      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line bg-paper px-3 py-2 text-xs text-ink-soft"
    >
      <span>
        {enabled
          ? `Diperbarui otomatis tiap ${seconds} detik`
          : "Pembaruan otomatis dijeda"}
        {lastUpdated ? ` Â· terakhir ${TIME.format(lastUpdated)}` : ""}
      </span>
      <button
        type="button"
        onClick={() => setEnabled((current) => !current)}
        className="inline-flex min-h-11 items-center rounded-md border border-line bg-surface px-2.5 font-semibold text-ink hover:bg-muted"
      >
        {enabled ? "Jeda" : "Lanjutkan"}
      </button>
    </output>
  );
}
