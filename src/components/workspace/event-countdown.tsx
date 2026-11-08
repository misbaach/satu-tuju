"use client";

import { useEffect, useState } from "react";

const SECOND = 1000;
const UNITS = [
  { label: "Hari", size: 86_400_000, modulo: Number.POSITIVE_INFINITY },
  { label: "Jam", size: 3_600_000, modulo: 24 },
  { label: "Menit", size: 60_000, modulo: 60 },
  { label: "Detik", size: SECOND, modulo: 60 },
] as const;

/** Time left until the first event, under the invitation hero; placeholders until mounted. */
export function EventCountdown({ target }: { readonly target: string }) {
  const [remainingMs, setRemainingMs] = useState<number | null>(null);

  useEffect(() => {
    const targetTime = new Date(target).getTime();
    const tick = () => setRemainingMs(Math.max(0, targetTime - Date.now()));
    tick();
    const interval = setInterval(tick, SECOND);
    return () => clearInterval(interval);
  }, [target]);

  if (remainingMs === 0) {
    return (
      <p className="text-center text-sm font-semibold text-ink">
        Hari bahagia telah tiba.
      </p>
    );
  }
  return (
    <dl className="grid grid-cols-4 divide-x divide-line" aria-live="off">
      {UNITS.map(({ label, size, modulo }) => (
        <div key={label} className="text-center">
          <dd className="text-xl font-bold text-ink tabular-nums">
            {remainingMs === null
              ? "–"
              : Math.floor(remainingMs / size) % modulo}
          </dd>
          <dt className="text-xs text-ink-soft">{label}</dt>
        </div>
      ))}
    </dl>
  );
}
