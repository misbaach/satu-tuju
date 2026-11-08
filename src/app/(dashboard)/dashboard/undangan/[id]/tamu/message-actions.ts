"use server";

import { refresh } from "next/cache";
import { readFormText } from "@/app/_shared/form-data";
import type { ScheduleKind } from "@/application/messaging/messaging-repository";
import type { MessagingOutcome } from "@/application/messaging/messaging-service";
import { requireProfile } from "@/composition/auth";
import { getMessagingService } from "@/composition/messaging";
import { INVITATION_NOT_FOUND_MESSAGE } from "../invitation-messages";
import type { GuestActionState } from "./form-state";

function readJson(formData: FormData, name: string): unknown {
  try {
    return JSON.parse(readFormText(formData, name));
  } catch {
    return null;
  }
}

function toState(
  previous: GuestActionState,
  outcome: MessagingOutcome,
  saved: (count: number) => string,
): GuestActionState {
  switch (outcome.kind) {
    case "saved":
      refresh();
      return {
        ok: true,
        message: saved(outcome.count),
        savedCount: (previous.savedCount ?? 0) + 1,
      };
    case "invalid":
      return {
        ok: false,
        message: outcome.message,
        ...(outcome.fieldErrors ? { fieldErrors: outcome.fieldErrors } : {}),
        savedCount: previous.savedCount ?? 0,
      };
    case "not_found":
      return { ok: false, message: INVITATION_NOT_FOUND_MESSAGE };
  }
}

/** "Tambah template" (no templateId) or "Simpan" on an existing one. */
export async function saveTemplateAction(
  previous: GuestActionState,
  formData: FormData,
): Promise<GuestActionState> {
  const actor = await requireProfile();
  const service = await getMessagingService("mutation");
  const outcome = await service.saveTemplate(
    actor,
    readFormText(formData, "invitationId"),
    readFormText(formData, "templateId") || null,
    {
      kind: readFormText(formData, "kind"),
      title: readFormText(formData, "title"),
      body: readFormText(formData, "body"),
    },
  );
  return toState(previous, outcome, () => "Template tersimpan.");
}

export async function deleteTemplateAction(formData: FormData): Promise<void> {
  const actor = await requireProfile();
  const service = await getMessagingService("mutation");
  await service.deleteTemplate(
    actor,
    readFormText(formData, "invitationId"),
    readFormText(formData, "templateId"),
  );
  refresh();
}

/** "Pengaturan" on Atur Jadwal. */
export async function scheduleAction(
  previous: GuestActionState,
  formData: FormData,
): Promise<GuestActionState> {
  const actor = await requireProfile();
  const service = await getMessagingService("mutation");
  const outcome = await service.schedule(
    actor,
    readFormText(formData, "invitationId"),
    readJson(formData, "schedule"),
  );
  return toState(previous, outcome, (count) => `${count} tamu dijadwalkan.`);
}

/** "Reset" the ticked guests. */
export async function resetSchedulesAction(
  previous: GuestActionState,
  formData: FormData,
): Promise<GuestActionState> {
  const actor = await requireProfile();
  const service = await getMessagingService("mutation");
  const outcome = await service.resetSchedules(
    actor,
    readFormText(formData, "invitationId"),
    readJson(formData, "reset"),
  );
  return toState(previous, outcome, (count) => `${count} jadwal dihapus.`);
}

/** "Kirim WA" opened WhatsApp with the message: it counts as sent. */
export async function markSentAction(
  invitationId: string,
  kind: ScheduleKind,
  guestId: string,
): Promise<void> {
  const actor = await requireProfile();
  const service = await getMessagingService("mutation");
  await service.markSent(actor, invitationId, kind, guestId);
  refresh();
}
