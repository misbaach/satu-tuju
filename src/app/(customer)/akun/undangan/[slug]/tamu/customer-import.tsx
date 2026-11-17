"use client";

import { type ReactNode, useState } from "react";
import { ImportDialog } from "@/app/(dashboard)/dashboard/undangan/[id]/tamu/import-dialog";
import { SOFT_BUTTON } from "@/components/customer/soft-ui";
import { importCustomerRowsAction } from "../guest-actions";

/** Download the guest-book template, fill it in, then upload it here (Basic owners). */
export function CustomerImport({
  invitationId,
  variant = "button",
  children,
}: {
  readonly invitationId: string;
  readonly variant?: "button" | "link";
  readonly children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={
          variant === "link"
            ? "inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-ink underline underline-offset-4"
            : SOFT_BUTTON
        }
      >
        {children}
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
