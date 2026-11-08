"use server";

import { redirect } from "next/navigation";
import { readFormText } from "@/app/_shared/form-data";
import { requireAdmin } from "@/composition/auth";
import { expirePublicInvitation, getEditorService } from "@/composition/editor";
import { getLibraryAdminService } from "@/composition/library";
import { editorPath } from "@/config/routes";
import type { EditorActionResult } from "@/editor/invitation-editor";
import { INVITATION_NOT_FOUND_MESSAGE } from "../invitation-messages";

const NOT_FOUND: EditorActionResult = {
  ok: false,
  message: INVITATION_NOT_FOUND_MESSAGE,
};

export async function saveDraftAction(
  invitationId: string,
  layout: unknown,
): Promise<EditorActionResult> {
  const actor = await requireAdmin();
  const service = await getEditorService("mutation");
  const outcome = await service.saveDraft(actor, invitationId, layout);
  switch (outcome.kind) {
    case "saved":
      return { ok: true, message: "Draft tersimpan." };
    case "rejected":
      return { ok: false, message: outcome.message };
    case "not_found":
      return NOT_FOUND;
  }
}

/** The editor's main button: the team publishes the invitation directly. */
export async function publishAction(
  invitationId: string,
  layout: unknown,
): Promise<EditorActionResult> {
  const actor = await requireAdmin();
  const service = await getEditorService("mutation");
  const outcome = await service.publish(actor, invitationId, layout);
  switch (outcome.kind) {
    case "published":
      expirePublicInvitation(outcome.id, [outcome.slug]);
      return {
        ok: true,
        message:
          "Undangan dipublikasikan. Tamu langsung melihat versi terbaru.",
      };
    case "rejected":
      return { ok: false, message: outcome.message };
    case "not_found":
      return NOT_FOUND;
  }
}

export async function chooseThemeAction(formData: FormData): Promise<void> {
  const actor = await requireAdmin();
  const invitationId = readFormText(formData, "invitationId");
  const service = await getEditorService("mutation");
  const outcome = await service.chooseTheme(
    actor,
    invitationId,
    readFormText(formData, "themeCode"),
  );
  if (outcome.kind !== "saved") {
    throw new Error(
      outcome.kind === "rejected"
        ? outcome.message
        : INVITATION_NOT_FOUND_MESSAGE,
    );
  }
  redirect(editorPath(invitationId));
}

/** "Simpan layout sebagai template baru" (admins): the theme starts hidden from customers. */
export async function saveAsThemeAction(
  name: string,
  layout: unknown,
): Promise<EditorActionResult> {
  const admin = await requireAdmin();
  const service = await getLibraryAdminService("mutation");
  const outcome = await service.saveLayoutAsTheme(admin, name, layout);
  return outcome.kind === "created"
    ? {
        ok: true,
        message: `Tema "${outcome.code}" tersimpan, tersembunyi dari customer. Aktifkan di Perpustakaan.`,
      }
    : { ok: false, message: outcome.message };
}
