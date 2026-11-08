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
  "flex min-h-10 w-full items-center gap-2 rounded-md px-3 text-left text-sm font-semibold text-ink hover:bg-gold-soft disabled:cursor-not-allowed disabled:text-ink-soft disabled:opacity-50";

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
  /** Share page limited to these guests. */
  readonly sendHref: string;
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
      <Link href={sendHref} className={`${action} bg-gold text-ink`}>
        <SendIcon />
        <span className="max-sm:sr-only">Kirim WhatsApp</span>
      </Link>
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
  view,
  onView,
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
  readonly view: "table" | "cards" | null;
  readonly onView: (view: "table" | "cards") => void;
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
        <h2 className="text-lg font-semibold text-ink">Semua tamu</h2>
        <p className="text-sm text-ink-soft">
          {selectedCount > 0
            ? `${selectedCount} tamu dipilih`
            : "Pilih tamu untuk mengubah atau menghapus sekaligus."}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={onAdd} className={`${TOOL} bg-gold`}>
          <PlusIcon />
          Tambah
        </button>
        <Link href={sharePath(invitationId)} className={TOOL}>
          <SendIcon />
          Kirim WhatsApp
        </Link>
        <Link
          href={guestGroupsPath(invitationId)}
          aria-label="Kelola grup"
          className={TOOL}
        >
          <UsersIcon />
          Grup Tamu
        </Link>
        <Link href={messageSchedulePath(invitationId)} className={TOOL}>
          <CalendarIcon />
          Jadwal
        </Link>
        <details className="relative">
          <summary
            className={`${TOOL} cursor-pointer list-none [&::-webkit-details-marker]:hidden`}
          >
            Lainnya
            <ChevronDownIcon />
          </summary>
          <div className="absolute left-0 z-30 mt-2 w-60 space-y-1 rounded-lg border-2 border-ink bg-surface p-2 shadow-hard sm:left-auto sm:right-0">
            <Link href={sharePath(invitationId)} className={MENU_ITEM}>
              <FileIcon />
              Kirim undangan
            </Link>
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
        <fieldset className="inline-flex overflow-hidden rounded-lg border-2 border-ink">
          <legend className="sr-only">Tampilan daftar tamu</legend>
          <button
            type="button"
            onClick={() => onView("table")}
            aria-pressed={view === "table"}
            className="min-h-11 px-3 text-sm font-semibold text-ink aria-pressed:bg-ink aria-pressed:text-white"
          >
            Tabel
          </button>
          <button
            type="button"
            onClick={() => onView("cards")}
            aria-pressed={view === "cards"}
            className="min-h-11 border-l-2 border-ink px-3 text-sm font-semibold text-ink aria-pressed:bg-ink aria-pressed:text-white"
          >
            Kartu
          </button>
        </fieldset>
      </div>
    </div>
  );
}
