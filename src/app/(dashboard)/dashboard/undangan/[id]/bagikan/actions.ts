"use server";

import { refresh } from "next/cache";
import { readFormText } from "@/app/_shared/form-data";
import type { ShareMessageState } from "@/components/sending/share-message-state";
import { requireProfile } from "@/composition/auth";
import { getGuestService } from "@/composition/guests";
import { INVITATION_NOT_FOUND_MESSAGE } from "../invitation-messages";

/** Bound to the invitation id. */
export async function saveShareMessageAction(
  invitationId: string,
  _state: ShareMessageState,
  formData: FormData,
): Promise<ShareMessageState> {
  const actor = await requireProfile();
  const service = await getGuestService("mutation");
  const outcome = await service.saveShareMessage(
    actor,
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
      return { kind: "error", message: INVITATION_NOT_FOUND_MESSAGE };
  }
}
