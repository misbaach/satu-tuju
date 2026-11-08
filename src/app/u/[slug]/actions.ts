"use server";

import { updateTag } from "next/cache";
import { readFormText } from "@/app/_shared/form-data";
import type { GuestResponseState } from "@/components/invitation/render-context";
import {
  invitationCacheTags,
  submitSharedRsvp,
  submitSharedWish,
} from "@/composition/public-invitation";

/** Hidden field people never see; a filled one means a bot, which gets a quiet "thanks". */
function isBot(formData: FormData): boolean {
  return readFormText(formData, "website") !== "";
}

/** RSVP from the shared link (Basic): the guest types their name. */
export async function submitSharedRsvpAction(
  slug: string,
  _state: GuestResponseState,
  formData: FormData,
): Promise<GuestResponseState> {
  const saved: GuestResponseState = {
    kind: "saved",
    message: "Terima kasih, konfirmasi tersimpan.",
  };
  if (isBot(formData)) return saved;
  const outcome = await submitSharedRsvp(slug, {
    name: readFormText(formData, "name"),
    status: readFormText(formData, "status"),
    pax: readFormText(formData, "pax") || undefined,
    events: formData
      .getAll("events")
      .filter((value): value is string => typeof value === "string"),
  });
  return outcome.kind === "rejected"
    ? { kind: "error", message: outcome.message }
    : saved;
}

/** A wish from the shared link; the cached wish list is expired when it is shown at once. */
export async function submitSharedWishAction(
  slug: string,
  invitationId: string,
  _state: GuestResponseState,
  formData: FormData,
): Promise<GuestResponseState> {
  if (isBot(formData)) {
    return { kind: "saved", message: "Terima kasih atas ucapan dan doanya." };
  }
  const outcome = await submitSharedWish(slug, {
    name: readFormText(formData, "name"),
    message: readFormText(formData, "message"),
  });
  if (outcome.kind === "rejected") {
    return { kind: "error", message: outcome.message };
  }
  if (outcome.awaitingReview) {
    return {
      kind: "saved",
      message:
        "Terima kasih! Ucapanmu akan tampil setelah ditinjau oleh mempelai.",
    };
  }
  updateTag(invitationCacheTags.wishes(invitationId));
  return { kind: "saved", message: "Terima kasih atas ucapan dan doanya." };
}
