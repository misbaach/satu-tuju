"use server";

import { refresh } from "next/cache";
import { readFormText } from "@/app/_shared/form-data";
import type { ImportState } from "@/app/(dashboard)/dashboard/undangan/[id]/tamu/form-state";
import type { ShareMessageState } from "@/components/sending/share-message-state";
import { requireCustomer } from "@/composition/auth";
import { getGuestService } from "@/composition/guests";
import type { AddNamesState } from "./add-names-state";

const NOT_FOUND = { error: "Undangan tidak ditemukan." };

function readRows(formData: FormData): unknown {
  try {
    return JSON.parse(readFormText(formData, "rows"));
  } catch {
    return null;
  }
}

export async function importCustomerRowsAction(
  _previous: ImportState,
  formData: FormData,
): Promise<ImportState> {
  const customer = await requireCustomer();
  const service = await getGuestService("mutation");
  const outcome = await service.importGuestRowsForOwner(
    customer,
    readFormText(formData, "invitationId"),
    readRows(formData),
    readFormText(formData, "groupName") || null,
  );
  switch (outcome.kind) {
    case "invalid":
      return { error: "File tidak terbaca. Pilih ulang filenya." };
    case "not_found":
      return NOT_FOUND;
    case "imported":
      if (outcome.importedCount > 0) refresh();
      return {
        result: {
          importedCount: outcome.importedCount,
          issues: outcome.issues,
          truncated: outcome.truncated,
        },
      };
  }
}

/** "Tambahkan tamu" (Basic): one guest per line, bound to the invitation id. */
export async function addGuestNamesAction(
  invitationId: string,
  _state: AddNamesState,
  formData: FormData,
): Promise<AddNamesState> {
  const customer = await requireCustomer();
  const service = await getGuestService("mutation");
  const names = readFormText(formData, "names");
  const salutation = readFormText(formData, "salutation");
  const outcome = await service.addGuestNames(customer, invitationId, {
    names,
    salutation,
  });
  switch (outcome.kind) {
    case "not_found":
      return { kind: "error", message: NOT_FOUND.error, names, salutation };
    case "invalid":
      return { kind: "error", message: outcome.message, names, salutation };
    case "added":
      if (outcome.addedCount > 0) refresh();
      return {
        kind: "added",
        addedCount: outcome.addedCount,
        existingCount: outcome.existingCount,
        tooLong: outcome.tooLong,
        invalidPhones: outcome.invalidPhones,
        truncated: outcome.truncated,
        salutation,
      };
  }
}

/** "Simpan pesan" (Basic): the kata pengantar sent with every link. */
export async function saveCustomerShareMessageAction(
  invitationId: string,
  _state: ShareMessageState,
  formData: FormData,
): Promise<ShareMessageState> {
  const customer = await requireCustomer();
  const service = await getGuestService("mutation");
  const outcome = await service.saveShareMessage(
    customer,
    invitationId,
    readFormText(formData, "message"),
  );
  switch (outcome.kind) {
    case "saved":
      refresh();
      return { kind: "saved" };
    case "invalid":
      return { kind: "error", message: outcome.message };
    case "not_found":
      return { kind: "error", message: NOT_FOUND.error };
  }
}

/** WhatsApp was opened for these guests: shown as "Terkirim". */
export async function markCustomerSentAction(
  invitationId: string,
  guestIds: readonly string[],
): Promise<void> {
  const customer = await requireCustomer();
  const service = await getGuestService("mutation");
  await service.markInvitationsSent(customer, invitationId, {
    ids: [...guestIds],
  });
  refresh();
}

/** "Hapus" on one guest of the customer's own list. */
export async function removeCustomerGuestsAction(
  invitationId: string,
  guestIds: readonly string[],
): Promise<void> {
  const customer = await requireCustomer();
  const service = await getGuestService("mutation");
  await service.deleteGuests(customer, invitationId, { ids: [...guestIds] });
  refresh();
}
