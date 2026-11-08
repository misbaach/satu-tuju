"use client";

import { useState } from "react";
import { ImportDialog } from "@/app/(dashboard)/dashboard/undangan/[id]/tamu/import-dialog";
import { BUTTON_CLASSES } from "@/components/ui/button-styles";
import { importCustomerRowsAction } from "./actions";

/** Download the guest-book template, fill it in, then upload it here. */
export function CustomerImport({
  invitationId,
}: {
  readonly invitationId: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`${BUTTON_CLASSES.primary} w-full sm:w-auto`}
      >
        Unduh template & unggah daftar tamu
      </button>
      {open ? (
        <ImportDialog
          invitationId={invitationId}
          importAction={importCustomerRowsAction}
          onClose={() => setOpen(false)}
        />
      ) : null}
    </>
  );
}
