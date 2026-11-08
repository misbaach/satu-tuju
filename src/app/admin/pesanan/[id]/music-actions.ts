"use server";

import { refresh } from "next/cache";
import { requireAdmin } from "@/composition/auth";
import {
  expireInvitationPage,
  getInvitationMusicService,
} from "@/composition/music";

export type PrepareMusicResult =
  | {
      readonly kind: "ready";
      readonly path: string;
      readonly uploadUrl: string;
    }
  | { readonly kind: "error"; readonly message: string };

/** Step 1: a one-time upload URL; the browser then sends the file straight to Storage. */
export async function prepareMusicUploadAction(
  invitationId: string,
  file: { readonly contentType: string; readonly size: number },
): Promise<PrepareMusicResult> {
  const admin = await requireAdmin();
  const service = await getInvitationMusicService();
  const outcome = await service.prepareUpload(admin, invitationId, file);
  return outcome.kind === "ready"
    ? { kind: "ready", ...outcome.target }
    : { kind: "error", message: outcome.message };
}

/** Step 2: attach the uploaded file to the invitation. */
export async function attachMusicAction(
  invitationId: string,
  path: string,
): Promise<{ readonly ok: boolean }> {
  const admin = await requireAdmin();
  const service = await getInvitationMusicService();
  const ok = await service.attach(admin, invitationId, path);
  if (ok) {
    expireInvitationPage(invitationId);
    refresh();
  }
  return { ok };
}

export async function removeMusicAction(invitationId: string): Promise<void> {
  const admin = await requireAdmin();
  const service = await getInvitationMusicService();
  await service.remove(admin, invitationId);
  expireInvitationPage(invitationId);
  refresh();
}
