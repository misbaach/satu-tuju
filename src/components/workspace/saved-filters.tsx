"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Dropdown } from "@/components/ui/dropdown";
import { CloseIcon } from "@/components/ui/icons";
import { useToast } from "@/components/ui/toast";

interface SavedFilter {
  readonly id: string;
  readonly label: string;
  /** Query string without the leading "?". */
  readonly query: string;
}

function storageKey(path: string): string {
  return `undangan-digital-kita:saved-filters:${path}`;
}

function readSaved(path: string): readonly SavedFilter[] {
  try {
    const raw = window.localStorage.getItem(storageKey(path));
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.flatMap((item) => {
      if (typeof item !== "object" || item === null) return [];
      const { id, label, query } = item as Record<string, unknown>;
      return typeof id === "string" &&
        typeof label === "string" &&
        typeof query === "string"
        ? [{ id, label, query }]
        : [];
    });
  } catch {
    return [];
  }
}

/**
 * Filters people use again (e.g. "Hadir · VIP") without retyping them. Stored in this
 * browser only; nothing about the guest list leaves the device.
 */
export function SavedFilters({
  path,
  query,
  label,
}: {
  readonly path: string;
  /** Current filters; empty when the list is unfiltered. */
  readonly query: string;
  /** Human summary of the current filters. */
  readonly label: string;
}) {
  const [saved, setSaved] = useState<readonly SavedFilter[]>([]);
  const { toast } = useToast();

  useEffect(() => {
    setSaved(readSaved(path));
  }, [path]);

  const persist = (next: readonly SavedFilter[]) => {
    setSaved(next);
    try {
      window.localStorage.setItem(storageKey(path), JSON.stringify(next));
    } catch {
      // Storage may be unavailable (private mode); the in-page list still works.
    }
  };

  const save = () => {
    if (!query) return;
    const id =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : String(Date.now());
    const next = [
      { id, label, query },
      ...saved.filter((item) => item.query !== query),
    ].slice(0, 5);
    persist(next);
    toast("Filter tersimpan.");
  };

  const remove = (id: string) => {
    persist(saved.filter((item) => item.id !== id));
    toast("Filter dihapus.");
  };

  return (
    <Dropdown label="Filter tersimpan" align="right" width="w-72">
      <div className="space-y-3 text-sm">
        <button
          type="button"
          onClick={save}
          disabled={!query}
          className="inline-flex min-h-10 w-full items-center justify-center rounded-xl border border-line bg-surface px-3 font-semibold text-ink hover:bg-paper disabled:cursor-not-allowed disabled:opacity-50"
        >
          Simpan filter ini
        </button>
        {saved.length === 0 ? (
          <p className="text-ink-soft">
            {query
              ? "Simpan kombinasi pencarian dan filter yang sering dipakai."
              : "Pilih filter atau cari dulu, lalu simpan di sini."}
          </p>
        ) : (
          <ul className="space-y-1">
            {saved.map((item) => (
              <li key={item.id} className="flex items-center gap-1">
                <Link
                  href={`${path}?${item.query}`}
                  className="flex min-h-10 min-w-0 flex-1 items-center truncate rounded-lg px-2 font-medium text-ink hover:bg-paper"
                >
                  {item.label}
                </Link>
                <button
                  type="button"
                  onClick={() => remove(item.id)}
                  aria-label={`Hapus filter ${item.label}`}
                  className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg text-ink-soft hover:bg-paper hover:text-ink"
                >
                  <CloseIcon />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Dropdown>
  );
}
