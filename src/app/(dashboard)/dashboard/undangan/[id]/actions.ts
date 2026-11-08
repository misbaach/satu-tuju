"use server";

import { refresh } from "next/cache";
import { readFormText } from "@/app/_shared/form-data";
import { requireProfile } from "@/composition/auth";
import { expirePublicInvitation, getEditorService } from "@/composition/editor";
import type { UploadImageResult } from "@/editor/editor-context";
import { INVITATION_NOT_FOUND_MESSAGE } from "./invitation-messages";

// Used by both the customer (their link, photos for their data) and the team (editor).

export interface SlugFormState {
  readonly slug: string;
  readonly message?: { readonly ok: boolean; readonly text: string };
}

export async function uploadImageAction(
  invitationId: string,
  formData: FormData,
): Promise<UploadImageResult> {
  const actor = await requireProfile();
  const file = formData.get("file");
  if (!(file instanceof Blob)) {
    return { ok: false, message: "Tidak ada file yang dikirim." };
  }
  const service = await getEditorService("mutation");
  const outcome = await service.uploadImage(actor, invitationId, {
    bytes: new Uint8Array(await file.arrayBuffer()),
    contentType: file.type,
    width: Number(readFormText(formData, "width")),
    height: Number(readFormText(formData, "height")),
  });
  switch (outcome.kind) {
    case "uploaded":
      return { ok: true, image: outcome.image };
    case "rejected":
      return { ok: false, message: outcome.message };
    case "not_found":
      return { ok: false, message: INVITATION_NOT_FOUND_MESSAGE };
  }
}

export async function changeSlugAction(
  previous: SlugFormState,
  formData: FormData,
): Promise<SlugFormState> {
  const actor = await requireProfile();
  const requested = readFormText(formData, "slug");
  const service = await getEditorService("mutation");
  const outcome = await service.changeSlug(
    actor,
    readFormText(formData, "invitationId"),
    requested,
  );
  switch (outcome.kind) {
    case "updated":
      // The old address must stop serving the cached page right away.
      expirePublicInvitation(outcome.id, [outcome.previousSlug, outcome.slug]);
      refresh();
      return {
        slug: outcome.slug,
        message: { ok: true, text: "Link undangan diperbarui." },
      };
    case "rejected":
      return { slug: requested, message: { ok: false, text: outcome.message } };
    case "not_found":
      return {
        ...previous,
        message: { ok: false, text: INVITATION_NOT_FOUND_MESSAGE },
      };
  }
}
