"use client";

import { useActionState, useEffect, useId, useState } from "react";
import { FIELD, PRIMARY_BUTTON } from "@/components/customer/soft-ui";
import { formatNumber, formatPhoneNumber } from "@/components/ui/format";
import { UploadIcon } from "@/components/ui/icons";
import { useToast } from "@/components/ui/toast";
import {
  MAX_GUEST_NAME_LENGTH,
  MAX_NAMES_PER_ADD,
  parseGuestNames,
} from "@/domain/guest/guest-names";
import type { AddNamesState } from "../add-names-state";
import { CustomerImport } from "./customer-import";

const IDLE: AddNamesState = { kind: "idle" };
const PREVIEW_LIMIT = 12;

export function addNamesResultText(
  state: Extract<AddNamesState, { kind: "added" }>,
): string {
  return [
    state.addedCount > 0
      ? `${formatNumber(state.addedCount)} tamu ditambahkan.`
      : "Tidak ada tamu baru.",
    state.existingCount > 0
      ? `${formatNumber(state.existingCount)} nama sudah ada di daftar.`
      : null,
    state.invalidPhones.length > 0
      ? `Nomor untuk ${state.invalidPhones.join(", ")} tidak terbaca, disimpan tanpa nomor.`
      : null,
    state.tooLong.length > 0
      ? `${formatNumber(state.tooLong.length)} nama dilewati karena lebih dari ${MAX_GUEST_NAME_LENGTH} karakter.`
      : null,
    state.truncated
      ? `Hanya ${MAX_NAMES_PER_ADD} baris pertama yang diproses; tambahkan sisanya lagi.`
      : null,
  ]
    .filter(Boolean)
    .join(" ");
}

/**
 * "Tambah tamu": one name per line (sapaan typed in front, number after a comma), or an
 * Excel file. The outcome appears as a bubble; an error stays by the button.
 */
export function NamesPanel({
  invitationId,
  action,
  onAdding,
}: {
  readonly invitationId: string;
  readonly action: (
    state: AddNamesState,
    formData: FormData,
  ) => Promise<AddNamesState>;
  /** Called as the names are sent, so the table can show them at once. */
  readonly onAdding: (names: readonly string[]) => void;
}) {
  const [state, formAction, pending] = useActionState(action, IDLE);
  const [names, setNames] = useState("");
  const ids = useId();
  const { toast } = useToast();
  const parsed = parseGuestNames(names);
  const shown = parsed.guests.slice(0, PREVIEW_LIMIT);

  // Added: start again with an empty box. An error keeps what was typed.
  useEffect(() => {
    if (state.kind === "added") {
      setNames("");
      toast(
        addNamesResultText(state),
        state.addedCount > 0 ? "success" : "info",
      );
    }
    if (state.kind === "error") setNames(state.names);
  }, [state, toast]);

  return (
    <div className="space-y-3">
      <form
        id={`${ids}-form`}
        className="space-y-3"
        action={(formData) => {
          // Shown in the table right away (optimistic), and the box is ready again; an
          // error puts the names back.
          onAdding(parsed.names);
          setNames("");
          formAction(formData);
        }}
      >
        <input type="hidden" name="salutation" value="" />
        <label
          htmlFor={`${ids}-names`}
          className="block text-sm font-semibold text-ink"
        >
          Nama tamu, satu per baris
        </label>
        <textarea
          id={`${ids}-names`}
          name="names"
          rows={6}
          value={names}
          onChange={(event) => setNames(event.target.value)}
          aria-describedby={`${ids}-hint`}
          placeholder={
            "Bapak Andi Pratama, 081234567890\nAndy & Zhea\nKeluarga Budi Santoso"
          }
          className={`${FIELD} py-2.5 leading-relaxed`}
        />
        <p id={`${ids}-hint`} className="text-xs text-ink-soft">
          Sapaan (Bapak, Ibu, Sdr.) di depan nama. Nomor WhatsApp opsional,
          setelah koma. Nama yang sudah ada tidak ditambahkan lagi.
        </p>
        {shown.length > 0 ? (
          <ul aria-live="polite" className="flex flex-wrap gap-1.5">
            {shown.map((guest) => (
              <li
                key={guest.name}
                className="rounded-full border border-line bg-paper px-2.5 py-0.5 text-xs text-ink"
              >
                {guest.name}
                {guest.phoneNumber ? (
                  <span className="text-ink-soft">
                    {" "}
                    · {formatPhoneNumber(guest.phoneNumber)}
                  </span>
                ) : null}
              </li>
            ))}
            {parsed.guests.length > shown.length ? (
              <li className="px-1 py-0.5 text-xs text-ink-soft">
                +{formatNumber(parsed.guests.length - shown.length)} lagi
              </li>
            ) : null}
          </ul>
        ) : null}
        {state.kind === "error" ? (
          <p role="alert" className="text-sm font-semibold text-danger">
            {state.message}
          </p>
        ) : null}
      </form>
      {/* The import dialog has its own form, so it sits outside this one. */}
      <div className="grid gap-2">
        <button
          type="submit"
          form={`${ids}-form`}
          disabled={parsed.names.length === 0 || pending}
          className={PRIMARY_BUTTON}
        >
          {pending
            ? "Menambahkan…"
            : parsed.names.length > 0
              ? `Tambahkan ${formatNumber(parsed.names.length)} ke daftar`
              : "Tambahkan ke daftar"}
        </button>
        <CustomerImport invitationId={invitationId}>
          <UploadIcon />
          Impor dari Excel
        </CustomerImport>
      </div>
    </div>
  );
}
