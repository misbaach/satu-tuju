"use client";

import {
  startTransition,
  useActionState,
  useCallback,
  useEffect,
  useId,
  useState,
} from "react";
import type { ScheduleKind } from "@/application/messaging/messaging-repository";
import { ActionNotice } from "@/components/ui/action-notice";
import { FormAlert } from "@/components/ui/form-alert";
import { INPUT } from "@/components/ui/form-field";
import {
  formatDateTime,
  formatNumber,
  formatPhoneNumber,
} from "@/components/ui/format";
import { SearchIcon } from "@/components/ui/icons";
import {
  previewValues,
  renderMessage,
} from "@/domain/messaging/message-template";
import type { MessageBase } from "@/domain/messaging/message-values";
import { whatsAppUrlFor } from "@/domain/messaging/whatsapp-link";
import { Modal, OnOff } from "../form-ui";
import {
  markSentAction,
  resetSchedulesAction,
  scheduleAction,
} from "./message-actions";
import { WhatsAppPreview } from "./whatsapp-preview";

export type ScheduleStatus = "sent" | "due" | "scheduled" | "none";

export interface ScheduleRow {
  readonly guestId: string;
  readonly sortCode: string | null;
  readonly name: string;
  readonly phoneNumber: string | null;
  readonly status: ScheduleStatus;
  /** "H-3 | 20:45". */
  readonly label: string | null;
  readonly templateTitle: string | null;
  /** When it was sent, or when it is due. */
  readonly at: string | null;
  /** The message this guest gets; null without a schedule. */
  readonly message: string | null;
}

export interface TemplateOption {
  readonly key: string;
  readonly title: string;
  readonly body: string;
}

const STATUS: Readonly<
  Record<ScheduleStatus, { label: string; className: string }>
> = {
  sent: { label: "Terkirim", className: "bg-status-ok-soft" },
  due: { label: "Jatuh tempo", className: "bg-status-warn-soft-strong" },
  scheduled: { label: "Terjadwal", className: "bg-status-info-soft" },
  none: { label: "Belum dijadwal", className: "bg-muted" },
};

const BUTTON =
  "nb-press inline-flex min-h-11 items-center gap-2 rounded-lg border-2 border-ink px-4 text-sm font-semibold text-ink disabled:opacity-50";

function whatsAppUrl(row: ScheduleRow): string {
  return whatsAppUrlFor(row.phoneNumber, row.message ?? "");
}

/** "Pengaturan Reminder": n days before / after, at a time, with a template. */
function SettingsDialog({
  invitationId,
  kind,
  chosen,
  templates,
  base,
  sender,
  timeZone,
  onDone,
  onClose,
}: {
  readonly invitationId: string;
  readonly kind: ScheduleKind;
  readonly chosen: readonly string[];
  readonly templates: readonly TemplateOption[];
  readonly base: MessageBase;
  readonly sender: string;
  readonly timeZone: string;
  readonly onDone: () => void;
  readonly onClose: () => void;
}) {
  const [state, formAction, pending] = useActionState(scheduleAction, {});
  const [all, setAll] = useState(chosen.length === 0);
  const [days, setDays] = useState(kind === "reminder" ? 3 : 1);
  const [time, setTime] = useState(kind === "reminder" ? "19:00" : "10:00");
  const [templateKey, setTemplateKey] = useState(templates[0]?.key ?? "");
  const formId = useId();
  const template = templates.find((item) => item.key === templateKey);

  useEffect(() => {
    if (state.ok) onDone();
  }, [state, onDone]);

  return (
    <Modal
      title={
        kind === "reminder" ? "Pengaturan Reminder" : "Pengaturan Terima Kasih"
      }
      onClose={onClose}
      footer={
        <div className="flex justify-end">
          <button
            type="submit"
            form={formId}
            disabled={pending}
            className={`${BUTTON} bg-gold`}
          >
            Simpan
          </button>
        </div>
      }
    >
      <form id={formId} action={formAction} className="space-y-4">
        <input type="hidden" name="invitationId" value={invitationId} />
        <input
          type="hidden"
          name="schedule"
          value={JSON.stringify({
            kind,
            all,
            guestIds: chosen,
            offsetDays: days,
            sendTime: time,
            templateKey,
          })}
        />
        <OnOff
          label="Atur ke semua tamu"
          value={all}
          onChange={setAll}
          hint={
            all
              ? "Semua tamu yang hadir dan belum dikirimi pesan ini."
              : `${chosen.length} tamu yang dicentang.`
          }
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1">
            <p className="text-sm font-medium text-ink">
              {kind === "reminder"
                ? "Jadwal (hari sebelum acara)"
                : "Jadwal (hari setelah acara)"}
            </p>
            <div className="flex">
              <button
                type="button"
                aria-label="Kurangi hari"
                onClick={() => setDays(Math.max(0, days - 1))}
                className="size-11 rounded-l-lg border-2 border-ink bg-muted text-lg font-bold"
              >
                −
              </button>
              <output
                aria-live="polite"
                className="flex h-11 min-w-16 flex-1 items-center justify-center border-y-2 border-ink bg-surface font-semibold"
              >
                {days}
              </output>
              <button
                type="button"
                aria-label="Tambah hari"
                onClick={() => setDays(Math.min(30, days + 1))}
                className="size-11 rounded-r-lg border-2 border-ink bg-gold text-lg font-bold"
              >
                +
              </button>
            </div>
          </div>
          <div className="space-y-1">
            <label
              htmlFor={`${formId}-time`}
              className="block text-sm font-medium text-ink"
            >
              Jam ({timeZone})
            </label>
            <input
              id={`${formId}-time`}
              type="time"
              value={time}
              onChange={(event) => setTime(event.target.value)}
              className={INPUT}
            />
          </div>
        </div>
        <div className="space-y-1">
          <label
            htmlFor={`${formId}-template`}
            className="block text-sm font-medium text-ink"
          >
            Pilih template
          </label>
          <select
            id={`${formId}-template`}
            value={templateKey}
            onChange={(event) => setTemplateKey(event.target.value)}
            className={INPUT}
          >
            {templates.map((item) => (
              <option key={item.key} value={item.key}>
                {item.title}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1">
          <p className="text-sm font-medium text-ink">Pratinjau</p>
          <WhatsAppPreview
            sender={sender}
            text={renderMessage(
              template?.body ?? "",
              previewValues(base, template?.title ?? ""),
            )}
          />
        </div>
      </form>
      {state.message && !state.ok ? (
        <FormAlert tone="error">{state.message}</FormAlert>
      ) : null}
    </Modal>
  );
}

function Row({
  row,
  checked,
  onCheck,
  onSent,
}: {
  readonly row: ScheduleRow;
  readonly checked: boolean;
  readonly onCheck: (on: boolean) => void;
  readonly onSent: () => void;
}) {
  const status = STATUS[row.status];
  return (
    <tr className="border-t border-ink/15 hover:bg-paper/70">
      <td className="px-3 py-2.5">
        <input
          type="checkbox"
          checked={checked}
          onChange={(event) => onCheck(event.target.checked)}
          aria-label={`Pilih ${row.name}`}
          className="size-5 accent-ink"
        />
      </td>
      <td className="px-3 py-2.5 text-ink-soft">{row.sortCode ?? "-"}</td>
      <td className="px-3 py-2.5 font-semibold">{row.name}</td>
      <td className="px-3 py-2.5 whitespace-nowrap">
        {row.phoneNumber ? formatPhoneNumber(row.phoneNumber) : "-"}
      </td>
      <td className="px-3 py-2.5">
        <span
          className={`inline-block rounded-full border border-ink px-2 py-0.5 text-xs font-semibold whitespace-nowrap ${status.className}`}
        >
          {status.label}
        </span>
      </td>
      <td className="px-3 py-2.5 whitespace-nowrap">{row.label ?? "-"}</td>
      <td className="px-3 py-2.5">{row.templateTitle ?? "-"}</td>
      <td className="px-3 py-2.5 whitespace-nowrap text-ink-soft">
        {row.at ? formatDateTime(row.at) : "-"}
      </td>
      <td className="px-3 py-2.5">
        {row.message && row.status !== "sent" ? (
          <div className="flex flex-wrap gap-1.5">
            <a
              href={whatsAppUrl(row)}
              target="_blank"
              rel="noopener noreferrer"
              className="nb-press inline-flex min-h-9 items-center rounded-md border-2 border-ink bg-gold px-3 text-xs font-semibold whitespace-nowrap text-ink"
            >
              Buka WA
            </a>
            <button
              type="button"
              onClick={onSent}
              className="nb-press inline-flex min-h-9 items-center rounded-md border-2 border-ink bg-surface px-3 text-xs font-semibold whitespace-nowrap text-ink"
            >
              Tandai terkirim
            </button>
          </div>
        ) : null}
      </td>
    </tr>
  );
}

/**
 * "Atur Jadwal": who gets a reminder (or thank-you message) and when. Messages are sent
 * by hand with "Buka WA"; "Tandai terkirim" records it explicitly.
 */
export function ScheduleBoard({
  invitationId,
  kind,
  rows,
  templates,
  base,
  sender,
  timeZone,
}: {
  readonly invitationId: string;
  readonly kind: ScheduleKind;
  readonly rows: readonly ScheduleRow[];
  readonly templates: readonly TemplateOption[];
  readonly base: MessageBase;
  readonly sender: string;
  readonly timeZone: string;
}) {
  const [settings, setSettings] = useState(false);
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const [search, setSearch] = useState("");
  const [resetState, resetAction, resetting] = useActionState(
    resetSchedulesAction,
    {},
  );
  const close = useCallback(() => setSettings(false), []);
  const done = useCallback(() => {
    setSettings(false);
    setSelected(new Set());
  }, []);

  useEffect(() => {
    if (resetState.ok) setSelected(new Set());
  }, [resetState]);

  const query = search.trim().toLowerCase();
  const shown = query
    ? rows.filter((row) => row.name.toLowerCase().includes(query))
    : rows;
  const chosen = shown
    .filter((row) => selected.has(row.guestId))
    .map((row) => row.guestId);

  const reset = () => {
    if (!window.confirm(`Hapus jadwal ${chosen.length} tamu yang dipilih?`)) {
      return;
    }
    const formData = new FormData();
    formData.set("invitationId", invitationId);
    formData.set("reset", JSON.stringify({ kind, guestIds: chosen }));
    startTransition(() => resetAction(formData));
  };

  return (
    <section aria-label="Jadwal pesan" className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setSettings(true)}
          className={`${BUTTON} bg-gold`}
        >
          Pengaturan
        </button>
        <button
          type="button"
          onClick={reset}
          disabled={chosen.length === 0 || resetting}
          className={`${BUTTON} bg-surface`}
        >
          Reset
        </button>
        <span className="text-sm text-ink-soft">
          {formatNumber(chosen.length)} dipilih
        </span>
        <div className="relative ml-auto w-full sm:w-64">
          <label htmlFor="schedule-search" className="sr-only">
            Cari tamu
          </label>
          <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-ink-soft">
            <SearchIcon />
          </span>
          <input
            id="schedule-search"
            type="search"
            value={search}
            placeholder="Cari nama"
            onChange={(event) => setSearch(event.target.value)}
            className={`${INPUT} py-2 pl-9`}
          />
        </div>
      </div>
      {resetState.message ? (
        <ActionNotice
          ok={resetState.ok}
          message={resetState.message}
          from={resetState}
        />
      ) : null}

      {shown.length === 0 ? (
        <p className="rounded-lg border-2 border-dashed border-ink p-6 text-center text-ink-soft">
          {query
            ? "Tidak ada tamu yang cocok."
            : "Belum ada tamu yang konfirmasi hadir."}
        </p>
      ) : (
        <div className="nb-card overflow-x-auto">
          <p className="border-b border-line px-3 py-2 text-xs text-ink-soft md:hidden">
            Geser tabel ke samping untuk melihat kolom lainnya.
          </p>
          <table className="w-full min-w-[820px] text-left text-sm text-ink">
            <caption className="sr-only">Jadwal pesan tamu</caption>
            <thead className="bg-paper">
              <tr>
                <th scope="col" className="px-3 py-2.5">
                  <input
                    type="checkbox"
                    checked={chosen.length === shown.length}
                    onChange={(event) =>
                      setSelected(
                        new Set(
                          event.target.checked
                            ? shown.map((row) => row.guestId)
                            : [],
                        ),
                      )
                    }
                    aria-label="Pilih semua tamu"
                    className="size-5 accent-ink"
                  />
                </th>
                {[
                  "Nomor",
                  "Nama",
                  "WhatsApp",
                  "Status",
                  "Jadwal",
                  "Template",
                  "Waktu kirim",
                  "",
                ].map((label) => (
                  <th
                    key={label || "aksi"}
                    scope="col"
                    className="px-3 py-2.5 font-semibold whitespace-nowrap"
                  >
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {shown.map((row) => (
                <Row
                  key={row.guestId}
                  row={row}
                  checked={selected.has(row.guestId)}
                  onCheck={(on) =>
                    setSelected((current) => {
                      const next = new Set(current);
                      if (on) next.add(row.guestId);
                      else next.delete(row.guestId);
                      return next;
                    })
                  }
                  onSent={() =>
                    startTransition(() =>
                      markSentAction(invitationId, kind, row.guestId),
                    )
                  }
                />
              ))}
            </tbody>
          </table>
        </div>
      )}

      {settings ? (
        <SettingsDialog
          invitationId={invitationId}
          kind={kind}
          chosen={chosen}
          templates={templates}
          base={base}
          sender={sender}
          timeZone={timeZone}
          onDone={done}
          onClose={close}
        />
      ) : null}
    </section>
  );
}
