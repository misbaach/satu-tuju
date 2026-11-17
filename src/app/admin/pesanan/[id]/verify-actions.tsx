"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import { buttonClass } from "@/components/ui/button-styles";
import { ConfirmSubmitButton } from "@/components/ui/confirm-submit-button";
import { changeOrderStatusAction } from "../actions";

function VerifyButton({ disabled }: { readonly disabled: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={disabled || pending}
      className={`${buttonClass("primary", "form")} disabled:cursor-not-allowed`}
    >
      {pending ? "Memverifikasi…" : "Verifikasi pembayaran (lunas)"}
    </button>
  );
}

/**
 * "Tindakan" while a proof waits: tick that the amount is in the bank statement, then
 * verify (the tick is the confirmation). Rejecting still asks first.
 */
export function VerifyActions({
  orderId,
  amountText,
  canReject,
}: {
  readonly orderId: string;
  /** "Rp 250.402". */
  readonly amountText: string;
  /** A proof was uploaded and can be sent back. */
  readonly canReject: boolean;
}) {
  const [checked, setChecked] = useState(false);
  return (
    <div className="space-y-3">
      <form action={changeOrderStatusAction} className="space-y-3">
        <input type="hidden" name="orderId" value={orderId} />
        <input type="hidden" name="status" value="paid" />
        <label className="flex cursor-pointer items-start gap-3 text-[15px] font-semibold text-ink">
          <input
            type="checkbox"
            checked={checked}
            onChange={(event) => setChecked(event.target.checked)}
            className="mt-0.5 size-5 shrink-0 accent-ink"
          />
          {amountText} sudah masuk di mutasi rekening
        </label>
        <VerifyButton disabled={!checked} />
      </form>
      {canReject ? (
        <form action={changeOrderStatusAction}>
          <input type="hidden" name="orderId" value={orderId} />
          <input type="hidden" name="status" value="awaiting_payment" />
          <ConfirmSubmitButton
            variant="danger"
            title="Tolak bukti transfer?"
            description="Customer akan diminta mengunggah bukti baru. Pastikan nominal dan rekening memang tidak cocok."
            confirmLabel="Tolak bukti"
            className="inline-flex min-h-11 w-full items-center justify-center rounded-lg border border-line bg-surface px-4 text-base font-semibold text-danger transition-colors hover:bg-status-warn-soft"
          >
            Tolak bukti, minta unggah ulang
          </ConfirmSubmitButton>
        </form>
      ) : null}
    </div>
  );
}
