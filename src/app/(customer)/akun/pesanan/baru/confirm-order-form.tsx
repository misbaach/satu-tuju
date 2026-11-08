"use client";

import Link from "next/link";
import { BUTTON_CLASSES } from "@/components/ui/button-styles";
import { SubmitButton } from "@/components/ui/submit-button";
import { ROUTES } from "@/config/routes";
import { confirmOrderAction } from "../../actions";

/** The explicit "yes, create it" step before an order exists. */
export function ConfirmOrderForm({
  packageId,
  packageCode,
}: {
  readonly packageId: string;
  readonly packageCode: string;
}) {
  return (
    <form action={confirmOrderAction}>
      <input type="hidden" name="packageId" value={packageId} />
      <input type="hidden" name="packageCode" value={packageCode} />
      <div className="flex flex-wrap gap-2">
        <div className="min-w-56 flex-1 sm:flex-none">
          <SubmitButton pendingLabel="Membuat pesanan…">
            Buat pesanan & lanjut bayar
          </SubmitButton>
        </div>
        <Link href={ROUTES.customer} className={BUTTON_CLASSES.secondary}>
          Batal
        </Link>
      </div>
    </form>
  );
}
