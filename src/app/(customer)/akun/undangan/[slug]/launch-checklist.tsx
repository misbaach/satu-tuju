"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { SOFT_BUTTON_SM, SOFT_CARD } from "@/components/customer/soft-ui";
import { CheckIcon } from "@/components/ui/icons";

type Done = { readonly spelling: boolean; readonly test: boolean };

const NOTHING_DONE: Done = { spelling: false, test: false };

function storageKey(slug: string) {
  return `satutuju:siap-sebar:${slug}`;
}

function readDone(slug: string): Done {
  try {
    const raw = window.localStorage.getItem(storageKey(slug));
    return raw ? { ...NOTHING_DONE, ...JSON.parse(raw) } : NOTHING_DONE;
  } catch {
    return NOTHING_DONE;
  }
}

/** The data card's "Lihat semua data", opened and scrolled to. */
export const DATA_DETAILS_ID = "data-undangan-lengkap";

function Item({
  number,
  done,
  title,
  detail,
  onToggle,
  action,
}: {
  readonly number: number;
  readonly done: boolean;
  readonly title: string;
  readonly detail: string;
  /** Null: done is derived (sent to everyone), not ticked by hand. */
  readonly onToggle: (() => void) | null;
  readonly action: React.ReactNode;
}) {
  const mark = (
    <span
      className={`grid size-7 shrink-0 place-items-center rounded-full text-xs font-bold ${done ? "bg-ink text-white" : "border-2 border-ink/25 text-ink-soft"}`}
    >
      {done ? <CheckIcon size={14} /> : number}
    </span>
  );
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-line px-4 py-3 first:border-t-0 sm:px-5">
      {onToggle ? (
        <button
          type="button"
          onClick={onToggle}
          aria-pressed={done}
          className="-m-2 grid size-11 shrink-0 place-items-center rounded-full"
        >
          {mark}
          <span className="sr-only">
            {done ? "Tandai belum selesai" : "Tandai selesai"}
          </span>
        </button>
      ) : (
        <span className="-m-2 grid size-11 shrink-0 place-items-center">
          {mark}
        </span>
      )}
      <div className="min-w-0 flex-1">
        <p
          className={`text-[15px] font-semibold ${done ? "text-ink-soft line-through decoration-ink/30" : "text-ink"}`}
        >
          {title}
        </p>
        <p className="text-sm text-ink-soft">{detail}</p>
      </div>
      <div className="shrink-0">{action}</div>
    </li>
  );
}

/**
 * "Sebelum disebar": three checks once the invitation is live. The first two are ticked
 * by the customer (kept in this browser); the third follows the guest list.
 */
export function LaunchChecklist({
  slug,
  testUrl,
  guestHref,
  sentAll,
}: {
  readonly slug: string;
  /** WhatsApp with a test message to the partner; null when there is no link yet. */
  readonly testUrl: string | null;
  readonly guestHref: string;
  /** Every guest on the list has been sent the invitation. */
  readonly sentAll: boolean;
}) {
  const [done, setDone] = useState<Done>(NOTHING_DONE);
  useEffect(() => setDone(readDone(slug)), [slug]);

  const update = (next: Partial<Done>) => {
    setDone((current) => {
      const merged = { ...current, ...next };
      try {
        window.localStorage.setItem(storageKey(slug), JSON.stringify(merged));
      } catch {
        // Private mode: the ticks only last for this visit.
      }
      return merged;
    });
  };

  const openData = () => {
    update({ spelling: true });
    const details = document.getElementById(DATA_DETAILS_ID);
    if (details instanceof HTMLDetailsElement) details.open = true;
    details?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const count = [done.spelling, done.test, sentAll].filter(Boolean).length;

  return (
    <section aria-labelledby="launch-title" className={SOFT_CARD}>
      <div className="flex flex-wrap items-baseline justify-between gap-2 px-4 pt-4 pb-2 sm:px-5">
        <h2 id="launch-title" className="text-base font-bold text-ink">
          Undanganmu sudah tayang. Sebelum disebar:
        </h2>
        <p className="text-sm text-ink-soft tabular-nums">
          {count} dari 3 selesai
        </p>
      </div>
      <ol>
        <Item
          number={1}
          done={done.spelling}
          title="Cek ejaan nama, tanggal, dan alamat"
          detail="Salah ketik paling sering terlewat. Minta revisi ke admin kalau ada."
          onToggle={() => update({ spelling: !done.spelling })}
          action={
            <button type="button" onClick={openData} className={SOFT_BUTTON_SM}>
              Cek data
            </button>
          }
        />
        <Item
          number={2}
          done={done.test}
          title="Kirim percobaan ke pasanganmu"
          detail="Lihat tampilannya di WhatsApp sebelum tamu menerimanya."
          onToggle={() => update({ test: !done.test })}
          action={
            testUrl ? (
              <a
                href={testUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => update({ test: true })}
                className={SOFT_BUTTON_SM}
              >
                Kirim tes
                <span className="sr-only"> (WhatsApp, tab baru)</span>
              </a>
            ) : null
          }
        />
        <Item
          number={3}
          done={sentAll}
          title="Kirim ke semua tamu"
          detail={
            sentAll
              ? "Semua tamu di daftar sudah dikirimi."
              : "Satu per satu lewat WhatsApp, dengan nama setiap tamu."
          }
          onToggle={null}
          action={
            <Link href={guestHref} className={SOFT_BUTTON_SM}>
              Buka daftar tamu
            </Link>
          }
        />
      </ol>
    </section>
  );
}
