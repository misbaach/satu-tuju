"use server";

import { refresh } from "next/cache";
import { requireProfile } from "@/composition/auth";
import { getGuestService } from "@/composition/guests";

/** "Kirim" in Kirim WhatsApp (manual): WhatsApp was opened for these guests. */
export async function markInvitationsSentAction(
  invitationId: string,
  guestIds: readonly string[],
): Promise<void> {
  const actor = await requireProfile();
  const service = await getGuestService("mutation");
  await service.markInvitationsSent(actor, invitationId, {
    ids: [...guestIds],
  });
  refresh();
}
