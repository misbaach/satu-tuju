"use client";

import { useEffect, useState } from "react";

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

const UNITS = [
  { label: "Hari", size: DAY, modulo: Number.POSITIVE_INFINITY },
  { label: "Jam", size: HOUR, modulo: 24 },
  { label: "Menit", size: MINUTE, modulo: 60 },
  { label: "Detik", size: SECOND, modulo: 60 },
] as const;

function splitRemaining(remainingMs: number) {
  return UNITS.map(({ label, size, modulo }) => ({
    label,
    value: Math.floor(remainingMs / size) % modulo,
  }));
}

/** The only client-side JavaScript on an invitation page; renders placeholders until mounted. */
export function CountdownTimer({ target }: { readonly target: string }) {
  const [remainingMs, setRemainingMs] = useState<number | null>(null);

  useEffect(() => {
    const targetTime = new Date(target).getTime();
    const tick = () => setRemainingMs(Math.max(0, targetTime - Date.now()));
    tick();
    const interval = setInterval(tick, SECOND);
    return () => clearInterval(interval);
  }, [target]);

  if (remainingMs === 0) {
    return <p className="font-semibold">Hari bahagia telah tiba.</p>;
  }

  const parts =
    remainingMs === null
      ? UNITS.map(({ label }) => ({ label, value: null }))
      : splitRemaining(remainingMs);

  return (
    <div className="grid grid-cols-4 gap-3" role="timer" aria-live="off">
      {parts.map(({ label, value }) => (
        <div
          key={label}
          className="rounded-xl bg-(--inv-primary) px-2 py-3 text-white"
        >
          {/* A new key per value replays the Full Motion flip (motion.css). */}
          <span
            key={value ?? "none"}
            data-part="count"
            className="block text-2xl font-semibold tabular-nums"
          >
            {value ?? "–"}
          </span>
          <span className="text-xs">{label}</span>
        </div>
      ))}
    </div>
  );
}
