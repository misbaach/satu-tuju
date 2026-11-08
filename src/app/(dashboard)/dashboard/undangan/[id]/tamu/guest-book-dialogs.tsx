"use client";

import type { GuestView } from "@/application/guest/guest-repository";
import type { EventOption, GroupOption } from "./form-state";
import { BulkEditDialog } from "./group-dialogs";
import type { Dialog } from "./guest-book-types";
import { GuestDialog } from "./guest-dialog";
import { ImportDialog } from "./import-dialog";

/** The open dialog of the guest book, if any. */
export function GuestBookDialogs({
  dialog,
  detail,
  chosen,
  invitationId,
  groups,
  events,
  groupName,
  onDone,
  onClose,
}: {
  readonly dialog: Dialog;
  readonly detail: GuestView | null;
  readonly chosen: readonly GuestView[];
  readonly invitationId: string;
  readonly groups: readonly GroupOption[];
  readonly events: readonly EventOption[];
  readonly groupName: string;
  readonly onDone: () => void;
  readonly onClose: () => void;
}) {
  const commonGroup =
    chosen.length > 0 &&
    chosen.every((guest) => guest.groupName === chosen[0]?.groupName)
      ? (chosen[0]?.groupName ?? groupName)
      : groupName;
  if (dialog?.kind === "add" || detail) {
    return (
      <GuestDialog
        key={detail?.id ?? "new"}
        invitationId={invitationId}
        guest={detail}
        events={events}
        groups={groups}
        defaultGroup={groupName}
        onClose={onClose}
      />
    );
  }
  switch (dialog?.kind) {
    case "bulk":
      return (
        <BulkEditDialog
          invitationId={invitationId}
          guestIds={chosen.map((guest) => guest.id)}
          groups={groups}
          defaultGroup={commonGroup}
          onDone={onDone}
          onClose={onClose}
        />
      );
    case "import":
      return (
        <ImportDialog
          invitationId={invitationId}
          groupName={groupName}
          onClose={onClose}
        />
      );
    default:
      return null;
  }
}
