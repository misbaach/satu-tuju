"use client";

import Link from "next/link";
import {
  CalendarIcon,
  ChatIcon,
  ChevronDownIcon,
  CloseIcon,
  DownloadIcon,
  FileIcon,
  MailIcon,
  PencilIcon,
  PlusIcon,
  SendIcon,
  TrashIcon,
  UploadIcon,
  UsersIcon,
} from "@/components/ui/icons";
import {
  guestGroupsPath,
  messageSchedulePath,
  messageTemplatesPath,
  sharePath,
} from "@/config/routes";

const TOOL =
  "nb-press inline-flex min-h-11 items-center gap-2 rounded-lg border-2 border-ink bg-surface px-4 text-sm font-semibold text-ink";

const MENU_ITEM =
  "flex min-h-10 w-full items-center gap-2 rounded-lg px-3 text-left text-sm font-medium text-ink hover:bg-paper disabled:cursor-not-allowed disabled:text-ink-soft disabled:opacity-50";

const MENU_ITEM_DANGER = MENU_ITEM.replace("text-ink", "text-danger");

/** Appears while guests are ticked: what can be done with them. */
export function SelectionBar({
  count,
  sendHref,
  onEdit,
  onDelete,
  onClear,
}: {
  readonly count: number;
  /** Share page limited to these guests; null when the team does not send (Basic). */
  readonly sendHref: string | null;
  readonly onEdit: () => void;
  readonly onDelete: () => void;
  readonly onClear: () => void;
}) {
  const action =
    "nb-press inline-flex min-h-11 items-center gap-2 rounded-lg border-2 border-ink px-3 text-sm font-semibold";
  return (
    <div
      role="toolbar"
      aria-label="Aksi untuk tamu yang dipilih"
      className="sticky bottom-3 z-20 flex items-center gap-2 rounded-xl border-2 border-ink bg-surface p-2 shadow-hard"
    >
      <span className="px-2 text-sm font-semibold text-ink">
        {count} dipilih
      </span>
      {sendHref ? (
        <Link href={sendHref} className={`${action} bg-brand text-ink`}>
          <SendIcon />
          <span className="max-sm:sr-only">Kirim WhatsApp</span>
        </Link>
      ) : null}
      <button
        type="button"
        onClick={onEdit}
        className={`${action} bg-surface text-ink`}
      >
        <PencilIcon />
        <span className="max-sm:sr-only">Edit info</span>
      </button>
      <button
        type="button"
        onClick={onDelete}
        className={`${action} bg-surface text-danger`}
      >
        <TrashIcon />
        <span className="max-sm:sr-only">Hapus</span>
      </button>
      <button
        type="button"
        onClick={onClear}
        aria-label="Batalkan pilihan"
        className="ml-auto inline-flex size-11 items-center justify-center rounded-lg text-ink-soft hover:bg-muted hover:text-ink"
      >
        <CloseIcon />
      </button>
    </div>
  );
}

/** The row above the filters: add, send, groups, schedule, and the list tools. */
export function GuestToolbar({
  invitationId,
  exportHref,
  selectedCount,
  emailCount,
  canSend,
  canSchedule,
  onAdd,
  onImport,
  onBulkEdit,
  onEmail,
  onBulkDelete,
}: {
  readonly invitationId: string;
  readonly exportHref: string;
  readonly selectedCount: number;
  readonly emailCount: number;
  /** The team writes and sends (Medium, Pro); Basic customers send themselves. */
  readonly canSend: boolean;
  /** "Smart reminder" (Pro). */
  readonly canSchedule: boolean;
  readonly onAdd: () => void;
  readonly onImport: () => void;
  readonly onBulkEdit: () => void;
  readonly onEmail: () => void;
  readonly onBulkDelete: () => void;
}) {
  const closeMenu = (event: { currentTarget: HTMLElement }) =>
    event.currentTarget.closest("details")?.removeAttribute("open");
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-ink">
          Semua tamu
        </h2>
        <p className="text-sm text-ink-soft">
          {selectedCount > 0
            ? `${selectedCount} tamu dipilih`
            : "Pilih tamu untuk mengubah atau menghapus sekaligus."}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {canSend ? (
          <Link href={sharePath(invitationId)} className={TOOL}>
            <SendIcon />
            Kirim WhatsApp
          </Link>
        ) : null}
        <Link
          href={guestGroupsPath(invitationId)}
          aria-label="Kelola grup"
          className={TOOL}
        >
          <UsersIcon />
          Grup Tamu
        </Link>
        {canSchedule ? (
          <Link href={messageSchedulePath(invitationId)} className={TOOL}>
            <CalendarIcon />
            Jadwal
          </Link>
        ) : null}
        <details className="relative">
          <summary
            className={`${TOOL} cursor-pointer list-none [&::-webkit-details-marker]:hidden`}
          >
            Lainnya
            <ChevronDownIcon />
          </summary>
          <div className="absolute left-0 z-30 mt-2 w-60 space-y-1 rounded-2xl border border-line bg-surface p-2 shadow-[0_12px_32px_rgb(24_20_17/0.14)] sm:left-auto sm:right-0">
            {canSend ? (
              <Link href={sharePath(invitationId)} className={MENU_ITEM}>
                <FileIcon />
                Kirim undangan
              </Link>
            ) : null}
            <button
              type="button"
              disabled={selectedCount === 0}
              onClick={(event) => {
                onBulkEdit();
                closeMenu(event);
              }}
              className={MENU_ITEM}
            >
              <PencilIcon />
              Edit Informasi Tamu
            </button>
            <button
              type="button"
              disabled={emailCount === 0}
              onClick={(event) => {
                onEmail();
                closeMenu(event);
              }}
              className={MENU_ITEM}
            >
              <MailIcon />
              Kirim Email
            </button>
            <Link
              href={messageTemplatesPath(invitationId)}
              className={MENU_ITEM}
            >
              <ChatIcon />
              Template WhatsApp
            </Link>
            <button
              type="button"
              onClick={(event) => {
                onImport();
                closeMenu(event);
              }}
              className={MENU_ITEM}
            >
              <UploadIcon />
              Impor
            </button>
            <a href={exportHref} className={MENU_ITEM}>
              <DownloadIcon />
              Ekspor
            </a>
            <div className="my-1 border-t border-line" />
            <button
              type="button"
              disabled={selectedCount === 0}
              onClick={(event) => {
                onBulkDelete();
                closeMenu(event);
              }}
              className={MENU_ITEM_DANGER}
            >
              <TrashIcon />
              Hapus{selectedCount > 0 ? ` (${selectedCount})` : ""}
            </button>
          </div>
        </details>
        <button
          type="button"
          onClick={onAdd}
          className="nb-press inline-flex min-h-11 items-center gap-2 rounded-lg border-2 border-ink bg-brand px-4 text-sm font-semibold text-ink"
        >
          <PlusIcon />
          Tambah tamu
        </button>
      </div>
    </div>
  );
}
