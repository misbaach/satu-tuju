"use client";

import { type ReactNode, useActionState, useEffect, useState } from "react";
import { BUTTON_CLASSES } from "@/components/ui/button-styles";
import { FormAlert } from "@/components/ui/form-alert";
import {
  formatDateTime,
  formatNumber,
  formatPhoneNumber,
} from "@/components/ui/format";
import {
  ArrowRightIcon,
  DownloadIcon,
  FileIcon,
  UploadIcon,
} from "@/components/ui/icons";
import { useOptionalToast } from "@/components/ui/toast";
import { useHydrated } from "@/components/ui/use-hydrated";
import {
  type ImportIssue,
  parseCsv,
  parseGuestRows,
} from "@/domain/guest/guest-import";
import { GUEST_CATEGORY_LABELS } from "@/domain/guest/guest-rules";
import { Modal } from "../form-ui";
import { importRowsAction } from "./actions";
import type { ImportState } from "./form-state";
import {
  IMPORT_PROBLEM_LABELS,
  IMPORT_TRUNCATED_MESSAGE,
} from "./guest-messages";

const PRIMARY = `${BUTTON_CLASSES.primary} cursor-pointer`;

const SECONDARY = BUTTON_CLASSES.secondary;

const TEMPLATE_HEADER = [
  "Nomor urut",
  "Nama",
  "Deskripsi",
  "Kategori",
  "Email",
  "Nomor WhatsApp",
  "Grup",
];
const TEMPLATE_ROWS = [
  ["B1", "Laila", "Teman SMA", "VVIP", "laila@gmail.com", "082198765432", ""],
  ["B2", "Sari", "", "VIP", "", "081312345678", "Keluarga"],
  ["B3", "Budi", "", "Regular", "", "", ""],
];

function cell(value: string): string {
  return /[",;\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value;
}

/** "Download contoh": the columns the import reads, with three example guests. */
function downloadTemplate() {
  const csv = [TEMPLATE_HEADER, ...TEMPLATE_ROWS]
    .map((row) => row.map(cell).join(","))
    .join("\r\n");
  const url = URL.createObjectURL(
    new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = "contoh-import-tamu.csv";
  link.click();
  URL.revokeObjectURL(url);
}

/** First sheet of an .xlsx, or a .csv; every cell as text. */
async function readRows(file: File): Promise<string[][]> {
  if (/\.csv$/i.test(file.name) || file.type === "text/csv") {
    return parseCsv(await file.text());
  }
  // Loaded only when a spreadsheet is chosen.
  const { readSheet } = await import("read-excel-file/universal");
  const rows = await readSheet(file);
  return rows.map((row) =>
    row.map((value) => (value === null ? "" : String(value))),
  );
}

function formatBytes(bytes: number): string {
  return bytes < 1024 * 1024
    ? `${(bytes / 1024).toFixed(2)} KB`
    : `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function IssueList({ issues }: { readonly issues: readonly ImportIssue[] }) {
  if (issues.length === 0) return null;
  return (
    <ul className="space-y-1 text-sm text-danger">
      {issues.slice(0, 20).map((issue) => (
        <li key={`${issue.line}-${issue.problem}`}>
          Baris {issue.line}: {IMPORT_PROBLEM_LABELS[issue.problem]} —{" "}
          <span className="text-ink-soft">{issue.text}</span>
        </li>
      ))}
      {issues.length > 20 ? (
        <li className="text-ink-soft">
          …dan {formatNumber(issues.length - 20)} baris lain
        </li>
      ) : null}
    </ul>
  );
}

/** A small spreadsheet, like the file the team is asked to fill in. */
function SpreadsheetPreview() {
  const letters = TEMPLATE_HEADER.map((_, index) =>
    String.fromCharCode(65 + index),
  );
  return (
    <div className="overflow-hidden rounded-lg border-2 border-ink">
      <div className="max-h-52 overflow-auto">
        <table className="w-full min-w-[680px] border-collapse text-[11px]">
          <thead>
            <tr className="bg-paper text-ink-soft">
              <th className="w-8 border border-line py-1 font-normal" />
              {letters.map((letter) => (
                <th
                  key={letter}
                  className="border border-line py-1 font-normal"
                >
                  {letter}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr className="bg-surface">
              <th className="border border-line bg-paper font-normal text-ink-soft">
                1
              </th>
              {TEMPLATE_HEADER.map((heading) => (
                <td
                  key={heading}
                  className="border border-line px-2 py-1 font-semibold whitespace-nowrap text-ink"
                >
                  {heading}
                </td>
              ))}
            </tr>
            {TEMPLATE_ROWS.map((row, index) => (
              <tr key={row[0]} className="bg-surface">
                <th className="border border-line bg-paper font-normal text-ink-soft">
                  {index + 2}
                </th>
                {row.map((value, cellIndex) => (
                  <td
                    key={`${row[0]}-${letters[cellIndex]}`}
                    className="border border-line px-2 py-1 whitespace-nowrap text-ink"
                  >
                    {value}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/** "Tinjau Tamu": what will be imported, before "Proses tamu". */
function Review({
  fileName,
  fileSize,
  modifiedAt,
  onDownload,
  rows,
}: {
  readonly fileName: string;
  readonly fileSize: number;
  readonly modifiedAt: number;
  readonly onDownload: () => void;
  readonly rows: readonly (readonly string[])[];
}) {
  const parsed = parseGuestRows(rows);
  return (
    <div className="space-y-4">
      <div className="rounded-xl border-2 border-ink bg-surface p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-lg border-2 border-ink bg-gold-soft text-ink">
              <FileIcon />
            </span>
            <div className="min-w-0">
              <p className="truncate font-semibold text-ink">{fileName}</p>
              <p className="text-sm text-ink-soft">
                {formatBytes(fileSize)} ·{" "}
                {formatDateTime(new Date(modifiedAt).toISOString())} ·{" "}
                <button
                  type="button"
                  onClick={onDownload}
                  className="text-ink-soft underline underline-offset-2 hover:text-ink"
                >
                  Download
                </button>
              </p>
            </div>
          </div>
          <p className="text-sm text-ink-soft">
            Total baris :{" "}
            <strong className="text-ink">
              {formatNumber(Math.max(rows.length - 1, 0))}
            </strong>
          </p>
        </div>
      </div>

      <p className="text-sm text-ink-soft">
        <strong className="text-ink">
          {formatNumber(parsed.guests.length)} tamu siap diimpor
        </strong>
        {parsed.issues.length > 0
          ? ` · ${formatNumber(parsed.issues.length)} baris dilewati`
          : ""}
      </p>

      <div className="max-h-[45dvh] overflow-auto rounded-xl border-2 border-ink">
        <table className="w-full min-w-[820px] border-collapse text-left text-sm">
          <thead className="sticky top-0 bg-paper">
            <tr className="border-b-2 border-ink">
              {[
                "No.",
                "No. Urut",
                "Nama",
                "Deskripsi",
                "Kategori",
                "Email",
                "Nomor WhatsApp",
                "Grup",
              ].map((label) => (
                <th
                  key={label}
                  className="px-3 py-2.5 font-semibold whitespace-nowrap text-ink"
                >
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {parsed.guests.map((guest, index) => (
              <tr
                key={guest.line}
                className="border-b border-line even:bg-paper/60"
              >
                <td className="px-3 py-2.5 text-ink-soft">{index + 1}</td>
                <td className="px-3 py-2.5 text-ink">{guest.sortCode}</td>
                <td className="px-3 py-2.5 font-medium whitespace-nowrap text-ink">
                  {guest.name}
                </td>
                <td className="px-3 py-2.5 text-ink">{guest.description}</td>
                <td className="px-3 py-2.5 whitespace-nowrap text-ink">
                  {GUEST_CATEGORY_LABELS[guest.category]}
                </td>
                <td className="px-3 py-2.5 text-ink">{guest.email}</td>
                <td className="px-3 py-2.5 whitespace-nowrap text-ink">
                  {guest.phoneNumber
                    ? formatPhoneNumber(guest.phoneNumber)
                    : ""}
                </td>
                <td className="px-3 py-2.5 text-ink">{guest.groupName}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <IssueList issues={parsed.issues} />
      {parsed.truncated ? (
        <p className="text-sm text-danger">{IMPORT_TRUNCATED_MESSAGE}</p>
      ) : null}
    </div>
  );
}

/** Before a file is chosen: the guide, "Pilih file" and "Unduh contoh". */
function ChooseFile({
  groupName,
  onChoose,
}: {
  readonly groupName: string;
  readonly onChoose: (file: File) => void;
}) {
  const hydrated = useHydrated();
  return (
    <div className="space-y-4">
      <SpreadsheetPreview />
      <div className="space-y-1 text-sm text-ink">
        <p>Impor tamu dengan mengikuti langkah berikut:</p>
        <ol className="list-decimal space-y-1 pl-5">
          <li>
            Buat file baru (.xls, .xlsx, .csv) atau klik tombol unduh di bawah
            (file panduan).
          </li>
          <li>
            Input data tamu undangan sesuai kebutuhanmu seperti gambar atau file
            yang sudah diunduh.
          </li>
          <li>Simpan file tersebut.</li>
          <li>Klik Pilih file.</li>
          <li>
            Periksa daftarnya, lalu klik <strong>Proses tamu</strong>.
          </li>
        </ol>
      </div>
      {groupName ? (
        <p className="text-sm text-ink-soft">
          Tamu tanpa grup di file akan masuk ke grup{" "}
          <strong className="text-ink">{groupName}</strong>.
        </p>
      ) : null}
      <div className="grid gap-2 sm:grid-cols-2">
        <label
          className={`${PRIMARY} cursor-pointer has-disabled:cursor-not-allowed has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-[#e6005c]`}
        >
          <UploadIcon />
          Pilih file
          <input
            type="file"
            accept=".xls,.xlsx,.csv,text/csv,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            disabled={!hydrated}
            className="sr-only"
            onChange={(event) => {
              const chosen = event.target.files?.[0];
              event.target.value = "";
              if (chosen) onChoose(chosen);
            }}
          />
        </label>
        <button type="button" onClick={downloadTemplate} className={SECONDARY}>
          <DownloadIcon />
          Unduh contoh
        </button>
      </div>
    </div>
  );
}

interface ChosenFile {
  readonly name: string;
  readonly size: number;
  readonly lastModified: number;
  readonly original: File;
  readonly rows: string[][];
}

/**
 * "Import Daftar tamu": choose an .xlsx or .csv, check it under "Tinjau Tamu", then
 * "Proses tamu". Guests without a group in the file join `groupName` (on a group's page).
 */
export type ImportAction = (
  previous: ImportState,
  formData: FormData,
) => Promise<ImportState>;

export function ImportDialog({
  invitationId,
  groupName = "",
  onClose,
  importAction = importRowsAction,
}: {
  readonly invitationId: string;
  readonly groupName?: string;
  readonly onClose: () => void;
  /** The team's action by default; the customer page passes its own. */
  readonly importAction?: ImportAction;
}) {
  const [state, formAction, pending] = useActionState<ImportState, FormData>(
    importAction,
    {},
  );
  const [file, setFile] = useState<ChosenFile | null>(null);
  const [readError, setReadError] = useState<string | null>(null);

  async function choose(chosen: File) {
    setReadError(null);
    try {
      setFile({
        name: chosen.name,
        size: chosen.size,
        lastModified: chosen.lastModified,
        original: chosen,
        rows: await readRows(chosen),
      });
    } catch {
      setReadError(
        "File tidak terbaca. Gunakan .xlsx atau .csv seperti file contoh.",
      );
    }
  }

  function downloadOriginal(chosen: File) {
    const url = URL.createObjectURL(chosen);
    const link = document.createElement("a");
    link.href = url;
    link.download = chosen.name;
    link.click();
    URL.revokeObjectURL(url);
  }

  const { result } = state;
  const notify = useOptionalToast();
  const importedText = (count: number) =>
    `${formatNumber(count)} tamu berhasil diimpor${groupName ? ` ke grup ${groupName}` : ""}.`;

  // The count appears as a bubble; with nothing skipped there is nothing left to show.
  // biome-ignore lint/correctness/useExhaustiveDependencies: once per import result
  useEffect(() => {
    if (!result || !notify) return;
    notify.toast(importedText(result.importedCount));
    if (result.issues.length === 0) onClose();
  }, [result]);

  const footer = result ? (
    <div className="flex justify-end">
      <button type="button" onClick={onClose} className={PRIMARY}>
        Selesai
      </button>
    </div>
  ) : file ? (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <button type="button" onClick={() => setFile(null)} className={SECONDARY}>
        Pilih file lain
      </button>
      <button
        type="submit"
        form="import-guests"
        disabled={pending}
        className={PRIMARY}
      >
        {pending ? "Memproses…" : "Proses tamu"}
        <ArrowRightIcon />
      </button>
    </div>
  ) : undefined;

  let body: ReactNode;
  if (result) {
    // The count went out as a bubble; the dialog stays only to show skipped rows.
    body = (
      <div className="space-y-3">
        {notify ? null : (
          <FormAlert tone="success">
            {importedText(result.importedCount)}
          </FormAlert>
        )}
        <IssueList issues={result.issues} />
      </div>
    );
  } else if (file) {
    body = (
      <form id="import-guests" action={formAction}>
        <input type="hidden" name="invitationId" value={invitationId} />
        <input type="hidden" name="groupName" value={groupName} />
        <input type="hidden" name="rows" value={JSON.stringify(file.rows)} />
        <Review
          fileName={file.name}
          fileSize={file.size}
          modifiedAt={file.lastModified}
          onDownload={() => downloadOriginal(file.original)}
          rows={file.rows}
        />
      </form>
    );
  } else {
    body = (
      <ChooseFile
        groupName={groupName}
        onChoose={(chosen) => void choose(chosen)}
      />
    );
  }

  return (
    <Modal
      title="Impor daftar tamu"
      onClose={onClose}
      footer={footer}
      width="lg"
    >
      {body}
      {readError ? <FormAlert tone="error">{readError}</FormAlert> : null}
      {state.error ? <FormAlert tone="error">{state.error}</FormAlert> : null}
    </Modal>
  );
}
