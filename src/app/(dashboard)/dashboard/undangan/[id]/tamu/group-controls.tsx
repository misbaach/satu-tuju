"use client";

import { useCallback, useState, useTransition } from "react";
import type { GuestGroup } from "@/application/guest/guest-repository";
import { BUTTON_CLASSES } from "@/components/ui/button-styles";
import { PencilIcon, PlusIcon, TrashIcon } from "@/components/ui/icons";
import { deleteGroupAction } from "./actions";
import type { EventOption, SendTemplate } from "./form-state";
import { GroupDialog } from "./group-dialogs";

/** "+ Tambah Grup Tamu" card on the groups page. */
export function AddGroupCard({
  invitationId,
  events,
  templates,
}: {
  readonly invitationId: string;
  readonly events: readonly EventOption[];
  readonly templates: readonly SendTemplate[];
}) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex size-full min-h-48 flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-ink bg-surface font-semibold text-ink hover:bg-brand-soft"
      >
        <PlusIcon />
        Tambah grup tamu
      </button>
      {open ? (
        <GroupDialog
          invitationId={invitationId}
          group={null}
          events={events}
          templates={templates}
          onClose={close}
        />
      ) : null}
    </>
  );
}

/** "Ubah" and delete on a group's page. */
export function GroupActions({
  invitationId,
  group,
  events,
  templates,
}: {
  readonly invitationId: string;
  readonly group: GuestGroup;
  readonly events: readonly EventOption[];
  readonly templates: readonly SendTemplate[];
}) {
  const [editing, setEditing] = useState(false);
  const [deleting, startDelete] = useTransition();
  const close = useCallback(() => setEditing(false), []);

  const remove = () => {
    const question =
      group.guestCount > 0
        ? `Hapus grup ${group.name}? ${group.guestCount} tamunya tetap ada, tanpa grup.`
        : `Hapus grup ${group.name}?`;
    if (!window.confirm(question)) return;
    const formData = new FormData();
    formData.set("invitationId", invitationId);
    formData.set("groupId", group.id);
    startDelete(() => deleteGroupAction(formData));
  };

  return (
    <div className="flex gap-2">
      <button
        type="button"
        onClick={() => setEditing(true)}
        className={BUTTON_CLASSES.primary}
      >
        <PencilIcon />
        Ubah
      </button>
      <button
        type="button"
        onClick={remove}
        disabled={deleting}
        aria-label={`Hapus grup ${group.name}`}
        className="nb-press inline-flex size-11 items-center justify-center rounded-lg border-2 border-ink bg-surface text-danger disabled:opacity-60"
      >
        <TrashIcon />
      </button>
      {editing ? (
        <GroupDialog
          invitationId={invitationId}
          group={group}
          events={events}
          templates={templates}
          onClose={close}
        />
      ) : null}
    </div>
  );
}
