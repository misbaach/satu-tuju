"use client";

import { useActionState, useId, useState } from "react";
import { FormAlert } from "@/components/ui/form-alert";
import { formatNumber } from "@/components/ui/format";
import { SubmitButton } from "@/components/ui/submit-button";
import {
  GUEST_SALUTATIONS,
  MAX_GUEST_NAME_LENGTH,
  MAX_NAMES_PER_ADD,
} from "@/domain/guest/guest-names";
import type { AddNamesState } from "./add-names-state";

const IDLE: AddNamesState = { kind: "idle" };

const FIELD =
  "block w-full rounded-lg border-2 border-ink bg-surface px-3 text-sm text-ink outline-none focus:ring-2 focus:ring-ink/15";

function countLines(text: string): number {
  return text.split(/\r?\n/).filter((line) => line.trim()).length;
}

function AddedSummary({
  state,
}: {
  readonly state: Extract<AddNamesState, { kind: "added" }>;
}) {
  const parts = [
    state.addedCount > 0
      ? `${formatNumber(state.addedCount)} tamu ditambahkan.`
      : "Tidak ada tamu baru.",
    state.existingCount > 0
      ? `${formatNumber(state.existingCount)} nama sudah ada di daftar.`
      : null,
    state.tooLong.length > 0
      ? `${formatNumber(state.tooLong.length)} nama dilewati karena lebih dari ${MAX_GUEST_NAME_LENGTH} karakter.`
      : null,
    state.truncated
      ? `Hanya ${MAX_NAMES_PER_ADD} baris pertama yang diproses; tambahkan sisanya lagi.`
      : null,
  ].filter(Boolean);
  return (
    <FormAlert tone={state.addedCount > 0 ? "success" : "error"}>
      {parts.join(" ")}
    </FormAlert>
  );
}

/** "Tulis nama tamu": one name per line; each becomes a guest with their own link. */
export function AddGuestNamesForm({
  action,
}: {
  readonly action: (
    state: AddNamesState,
    formData: FormData,
  ) => Promise<AddNamesState>;
}) {
  const [state, formAction] = useActionState(action, IDLE);
  const [count, setCount] = useState(0);
  const id = useId();
  // After an error the form keeps what was typed; after success it starts empty.
  const typed = state.kind === "error" ? state.names : "";
  const salutation = state.kind === "idle" ? "" : state.salutation;

  return (
    <form
      action={(formData) => {
        setCount(0);
        formAction(formData);
      }}
      className="space-y-3"
    >
      <div className="grid gap-3 sm:grid-cols-[12rem_minmax(0,1fr)]">
        <div className="space-y-1">
          <label
            htmlFor={`${id}-salutation`}
            className="block text-sm font-medium text-ink"
          >
            Sapaan
          </label>
          <select
            id={`${id}-salutation`}
            name="salutation"
            defaultValue={salutation}
            key={`salutation-${salutation}`}
            className={`${FIELD} min-h-11`}
          >
            {GUEST_SALUTATIONS.map((value) => (
              <option key={value} value={value}>
                {value || "Tanpa sapaan"}
              </option>
            ))}
          </select>
          <p className="text-xs text-ink-soft">
            Ditambahkan di depan setiap nama.
          </p>
        </div>
        <div className="space-y-1">
          <div className="flex items-baseline justify-between gap-2">
            <label
              htmlFor={`${id}-names`}
              className="block text-sm font-medium text-ink"
            >
              Nama tamu
            </label>
            <span className="text-xs text-ink-soft tabular-nums">
              {formatNumber(count)} nama
            </span>
          </div>
          <textarea
            id={`${id}-names`}
            name="names"
            rows={6}
            required
            defaultValue={typed}
            key={`names-${state.kind}-${typed.length}`}
            onChange={(event) => setCount(countLines(event.target.value))}
            aria-describedby={`${id}-hint`}
            placeholder={"Andi Pratama\nKeluarga Budi Santoso\nRina & Partner"}
            className={`${FIELD} py-2.5`}
          />
          <p id={`${id}-hint`} className="text-xs text-ink-soft">
            Satu nama per baris, bisa ditempel dari catatan atau WhatsApp. Nama
            yang sudah ada tidak ditambahkan lagi.
          </p>
        </div>
      </div>
      {state.kind === "error" ? (
        <FormAlert tone="error">{state.message}</FormAlert>
      ) : null}
      {state.kind === "added" ? <AddedSummary state={state} /> : null}
      <div className="sm:w-56">
        <SubmitButton pendingLabel="Menambahkan…">Tambahkan tamu</SubmitButton>
      </div>
    </form>
  );
}
