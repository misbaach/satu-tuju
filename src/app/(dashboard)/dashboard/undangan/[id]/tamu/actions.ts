"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { readFormText } from "@/app/_shared/form-data";
import type { GuestChangeOutcome } from "@/application/guest/guest-service";
import { requireProfile } from "@/composition/auth";
import { getGuestService } from "@/composition/guests";
import { guestGroupsPath } from "@/config/routes";
import { INVITATION_NOT_FOUND_MESSAGE } from "../invitation-messages";
import type { GuestActionState, ImportState } from "./form-state";

/** Fields of "Tambah Tamu" / "Detail Tamu" → Informasi. */
function readGuest(formData: FormData) {
  return {
    name: readFormText(formData, "name"),
    phoneNumber: readFormText(formData, "phoneNumber"),
    groupName: readFormText(formData, "groupName"),
    email: readFormText(formData, "email"),
    description: readFormText(formData, "description"),
    category: readFormText(formData, "category") || "regular",
    sortCode: readFormText(formData, "sortCode"),
  };
}

/** Lists sent as JSON by the dialogs (ticked guests, events). */
function readJson(formData: FormData, name: string): unknown {
  try {
    return JSON.parse(readFormText(formData, name));
  } catch {
    return null;
  }
}

const NOT_FOUND: GuestActionState = {
  ok: false,
  message: INVITATION_NOT_FOUND_MESSAGE,
};

function toState(
  outcome: GuestChangeOutcome,
  saved: (count: number) => string,
): GuestActionState {
  switch (outcome.kind) {
    case "saved":
      refresh();
      return { ok: true, message: saved(outcome.count) };
    case "invalid":
      return { ok: false, message: outcome.message };
    case "not_found":
      return NOT_FOUND;
  }
}

/** "Tambah Tamu" (no guestId) or "Simpan" in Detail Tamu → Informasi. */
export async function saveGuestAction(
  previous: GuestActionState,
  formData: FormData,
): Promise<GuestActionState> {
  const actor = await requireProfile();
  const service = await getGuestService("mutation");
  const invitationId = readFormText(formData, "invitationId");
  const guestId = readFormText(formData, "guestId");
  const outcome = guestId
    ? await service.updateGuest(
        actor,
        invitationId,
        guestId,
        readGuest(formData),
      )
    : await service.addGuest(actor, invitationId, readGuest(formData));
  switch (outcome.kind) {
    case "saved":
      refresh();
      return {
        ok: true,
        message: "Tamu tersimpan.",
        savedCount: (previous.savedCount ?? 0) + 1,
      };
    case "invalid":
      return {
        ok: false,
        message: "Periksa isian yang ditandai.",
        fieldErrors: outcome.fieldErrors,
        savedCount: previous.savedCount ?? 0,
      };
    case "not_found":
      return NOT_FOUND;
  }
}

export async function deleteGuestAction(formData: FormData): Promise<void> {
  const actor = await requireProfile();
  const service = await getGuestService("mutation");
  await service.deleteGuest(
    actor,
    readFormText(formData, "invitationId"),
    readFormText(formData, "guestId"),
  );
  refresh();
}

/** Detail Tamu → RSVP. */
export async function saveGuestRsvpAction(
  _previous: GuestActionState,
  formData: FormData,
): Promise<GuestActionState> {
  const actor = await requireProfile();
  const service = await getGuestService("mutation");
  const outcome = await service.saveGuestRsvp(
    actor,
    readFormText(formData, "invitationId"),
    readFormText(formData, "guestId"),
    {
      status: readFormText(formData, "status"),
      pax: readFormText(formData, "pax") || undefined,
      events: formData
        .getAll("events")
        .filter((value): value is string => typeof value === "string"),
    },
  );
  return toState(outcome, () => "RSVP tersimpan.");
}

/** Detail Tamu → Sesi Acara. */
export async function saveGuestSessionsAction(
  _previous: GuestActionState,
  formData: FormData,
): Promise<GuestActionState> {
  const actor = await requireProfile();
  const service = await getGuestService("mutation");
  const outcome = await service.saveGuestSessions(
    actor,
    readFormText(formData, "invitationId"),
    readFormText(formData, "guestId"),
    readJson(formData, "sessions"),
  );
  return toState(outcome, () => "Sesi acara tersimpan.");
}

/** "Edit Informasi Tamu" for the ticked guests. */
export async function editGuestsAction(
  _previous: GuestActionState,
  formData: FormData,
): Promise<GuestActionState> {
  const actor = await requireProfile();
  const service = await getGuestService("mutation");
  const outcome = await service.editGuests(
    actor,
    readFormText(formData, "invitationId"),
    readJson(formData, "edit"),
  );
  return toState(outcome, (count) => `${count} tamu diubah.`);
}

/** "Hapus" for the ticked guests. */
export async function deleteGuestsAction(
  _previous: GuestActionState,
  formData: FormData,
): Promise<GuestActionState> {
  const actor = await requireProfile();
  const service = await getGuestService("mutation");
  const outcome = await service.deleteGuests(
    actor,
    readFormText(formData, "invitationId"),
    { ids: readJson(formData, "ids") },
  );
  return toState(outcome, (count) => `${count} tamu dihapus.`);
}

/** "Proses Tamu" after "Tinjau Tamu": the spreadsheet rows, checked again on the server. */
export async function importRowsAction(
  _previous: ImportState,
  formData: FormData,
): Promise<ImportState> {
  const actor = await requireProfile();
  const service = await getGuestService("mutation");
  const outcome = await service.importGuestRows(
    actor,
    readFormText(formData, "invitationId"),
    readJson(formData, "rows"),
    readFormText(formData, "groupName") || null,
  );
  switch (outcome.kind) {
    case "invalid":
      return { error: "File tidak terbaca. Pilih ulang filenya." };
    case "not_found":
      return { error: INVITATION_NOT_FOUND_MESSAGE };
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

/** "Tambah Grup" (no groupId) or "Ubah" a group. */
export async function saveGroupAction(
  previous: GuestActionState,
  formData: FormData,
): Promise<GuestActionState> {
  const actor = await requireProfile();
  const service = await getGuestService("mutation");
  const outcome = await service.saveGroup(
    actor,
    readFormText(formData, "invitationId"),
    readFormText(formData, "groupId") || null,
    {
      name: readFormText(formData, "name"),
      description: readFormText(formData, "description"),
      sessions: readJson(formData, "sessions") ?? undefined,
      primaryEventTitle: readFormText(formData, "primaryEventTitle"),
      rsvp: readJson(formData, "rsvp") ?? undefined,
    },
  );
  switch (outcome.kind) {
    case "saved":
      refresh();
      return {
        ok: true,
        message: "Grup tersimpan.",
        savedCount: (previous.savedCount ?? 0) + 1,
      };
    case "invalid":
      return {
        ok: false,
        message: "Periksa isian yang ditandai.",
        fieldErrors: outcome.fieldErrors,
        savedCount: previous.savedCount ?? 0,
      };
    case "not_found":
      return NOT_FOUND;
  }
}

/** Deletes the group (its guests stay, without a group) and goes back to the groups. */
export async function deleteGroupAction(formData: FormData): Promise<void> {
  const actor = await requireProfile();
  const service = await getGuestService("mutation");
  const invitationId = readFormText(formData, "invitationId");
  await service.deleteGroup(
    actor,
    invitationId,
    readFormText(formData, "groupId"),
  );
  redirect(guestGroupsPath(invitationId));
}
