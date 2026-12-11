"use client";

import { useEffect, useState } from "react";
import {
  PRIMARY_BUTTON_SM,
  SOFT_BUTTON_SM,
} from "@/components/customer/soft-ui";
import { AlertIcon } from "@/components/ui/icons";

function keyFor(orderIds: readonly string[]) {
  return `satutuju:pesanan-ganda:${orderIds.toSorted().join(",")}`;
}

/**
 * Two waiting orders of the same package, probably one by mistake: "Kabari admin", or
 * "Keduanya benar" (remembered in this browser for these orders).
 */
export function DuplicateWarning({
  packageName,
  orderIds,
  chatUrl,
}: {
  readonly packageName: string;
  readonly orderIds: readonly string[];
  readonly chatUrl: string | null;
}) {
  const [hidden, setHidden] = useState(true);
  const key = keyFor(orderIds);

  useEffect(() => {
    try {
      setHidden(window.localStorage.getItem(key) === "ok");
    } catch {
      setHidden(false);
    }
  }, [key]);

  if (hidden) return null;
  const numbers = orderIds.map((id) => `#${id.slice(0, 8)}`);
  const count = orderIds.length === 2 ? "Dua" : String(orderIds.length);

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border border-brand/70 bg-brand-soft/70 px-4 py-2.5">
      <span className="text-brand-ink">
        <AlertIcon size={18} />
      </span>
      <p className="min-w-0 flex-[1_1_15rem] text-sm text-ink">
        <strong className="font-semibold">
          {count} pesanan {packageName} sedang diproses
        </strong>{" "}
        ({numbers.join(" dan ")}). Kalau salah satunya tidak sengaja, kabari
        admin supaya dibatalkan.
      </p>
      <div className="flex flex-wrap gap-2">
        {chatUrl ? (
          <a
            href={chatUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={PRIMARY_BUTTON_SM}
          >
            Kabari admin
            <span className="sr-only"> (WhatsApp, tab baru)</span>
          </a>
        ) : null}
        <button
          type="button"
          onClick={() => {
            setHidden(true);
            try {
              window.localStorage.setItem(key, "ok");
            } catch {
              // Hidden for this visit only.
            }
          }}
          className={SOFT_BUTTON_SM}
        >
          Keduanya benar
        </button>
      </div>
    </div>
  );
}
