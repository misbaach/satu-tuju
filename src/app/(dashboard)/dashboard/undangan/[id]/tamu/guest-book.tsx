"use client";

import {
  type ReactNode,
  startTransition,
  useActionState,
  useCallback,
  useEffect,
  useState,
} from "react";
import type { GuestView } from "@/application/guest/guest-repository";
import { ActionNotice } from "@/components/ui/action-notice";
import { sharePath } from "@/config/routes";
import type { PackageScope } from "@/domain/catalog/package-scope";
import { deleteGuestsAction } from "./actions";
import type { EventOption, GroupOption, SendingData } from "./form-state";
import { GuestBookDialogs } from "./guest-book-dialogs";
import { GuestRows } from "./guest-book-rows";
import { GuestToolbar, SelectionBar } from "./guest-book-toolbar";
import type { Dialog, RowProps } from "./guest-book-types";
import { invitationMessage } from "./invitation-message";

/**
 * The guest list: "Tambah", "Import", "Ekspor"; tick guests to edit or delete them;
 * click a name for Detail Tamu. Cards on phones, a table on larger screens.
 */
export function GuestBook({
  invitationId,
  guests,
  groups,
  events,
  groupName = "",
  exportHref,
  sending,
  scope,
  footer,
  children,
}: {
  readonly invitationId: string;
  readonly guests: readonly GuestView[];
  readonly groups: readonly GroupOption[];
  readonly events: readonly EventOption[];
  /** On a group's page: new and imported guests join it. */
  readonly groupName?: string;
  readonly exportHref: string;
  readonly sending: SendingData;
  /** Sending and reminders follow the package (Basic: the customer sends). */
  readonly scope: PackageScope;
  /** Search, filters and status chips, rendered by the server page. */
  readonly children?: ReactNode;
  /** Under the table, inside its card ("3 dari 3 tamu"). */
  readonly footer?: ReactNode;
}) {
  const [dialog, setDialog] = useState<Dialog>(null);
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const [deleteState, deleteAction, deleting] = useActionState(
    deleteGuestsAction,
    {},
  );
  const close = useCallback(() => setDialog(null), []);
  const clear = useCallback(() => {
    setSelected(new Set());
    setDialog(null);
  }, []);

  useEffect(() => {
    if (deleteState.ok) setSelected(new Set());
  }, [deleteState]);

  // Ticks only count for guests on this page.
  const chosen = guests.filter((guest) => selected.has(guest.id));
  const allChosen = guests.length > 0 && chosen.length === guests.length;
  // The open detail follows the list after a save.
  const detail =
    dialog?.kind === "detail"
      ? (guests.find((guest) => guest.id === dialog.guest.id) ?? dialog.guest)
      : null;

  const check = (id: string) => (on: boolean) =>
    setSelected((current) => {
      const next = new Set(current);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });
  const rowProps = (guest: GuestView): RowProps => ({
    guest,
    message: invitationMessage(sending.message, guest, sending),
    link: sending.links[guest.id] ?? "",
    checked: selected.has(guest.id),
    onCheck: check(guest.id),
    onOpen: () => setDialog({ kind: "detail", guest }),
  });

  const bulkDelete = () => {
    if (!window.confirm(`Hapus ${chosen.length} tamu yang dipilih?`)) return;
    const formData = new FormData();
    formData.set("invitationId", invitationId);
    formData.set("ids", JSON.stringify(chosen.map((guest) => guest.id)));
    startTransition(() => deleteAction(formData));
  };
  const emailChosen = () => {
    const recipients = chosen
      .map((guest) => guest.email)
      .filter((email): email is string => Boolean(email));
    if (recipients.length === 0) return;
    const subject =
      `Undangan Pernikahan ${sending.base.nama_kedua_mempelai}`.trim();
    const body =
      "Halo,\n\nBerikut kami kirimkan undangan pernikahan kami. Terima kasih.";
    window.location.href = `mailto:?bcc=${encodeURIComponent(recipients.join(","))}&subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };
  const selectAll = (on: boolean) =>
    setSelected(new Set(on ? guests.map((guest) => guest.id) : []));

  return (
    <section aria-label="Daftar tamu" className="space-y-3">
      <GuestToolbar
        invitationId={invitationId}
        exportHref={exportHref}
        selectedCount={chosen.length}
        canSend={scope.teamGuestEntry}
        canSchedule={scope.smartReminder}
        emailCount={chosen.filter((guest) => Boolean(guest.email)).length}
        onAdd={() => setDialog({ kind: "add" })}
        onImport={() => setDialog({ kind: "import" })}
        onBulkEdit={() => setDialog({ kind: "bulk" })}
        onEmail={emailChosen}
        onBulkDelete={bulkDelete}
      />

      {children}

      {deleteState.message ? (
        <ActionNotice
          ok={deleteState.ok}
          message={deleting ? "Menghapus…" : deleteState.message}
          from={deleteState}
        />
      ) : null}

      {guests.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-line bg-surface p-8 text-center text-ink-soft">
          Belum ada tamu di sini. Tambahkan satu per satu atau impor dari file.
        </p>
      ) : (
        <GuestRows
          guests={guests}
          allChosen={allChosen}
          onSelectAll={selectAll}
          rowProps={rowProps}
          footer={footer}
        />
      )}

      {chosen.length > 0 ? (
        <SelectionBar
          count={chosen.length}
          sendHref={
            scope.teamGuestEntry
              ? `${sharePath(invitationId)}?tamu=${encodeURIComponent(
                  chosen.map((guest) => guest.id).join(","),
                )}`
              : null
          }
          onEdit={() => setDialog({ kind: "bulk" })}
          onDelete={bulkDelete}
          onClear={() => setSelected(new Set())}
        />
      ) : null}

      <GuestBookDialogs
        dialog={dialog}
        detail={detail}
        chosen={chosen}
        invitationId={invitationId}
        groups={groups}
        events={events}
        groupName={groupName}
        onDone={clear}
        onClose={close}
      />
    </section>
  );
}
