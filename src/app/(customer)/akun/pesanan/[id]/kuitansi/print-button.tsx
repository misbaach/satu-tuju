"use client";

import { PRIMARY_BUTTON } from "@/components/customer/soft-ui";
import { DownloadIcon } from "@/components/ui/icons";

/** The browser's print dialog, where "Simpan sebagai PDF" is one of the printers. */
export function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className={PRIMARY_BUTTON}
    >
      <DownloadIcon />
      Cetak / simpan PDF
    </button>
  );
}
