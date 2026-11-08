"use server";

import { refresh, updateTag } from "next/cache";
import { readFormText } from "@/app/_shared/form-data";
import type { GuestResponseState } from "@/components/invitation/render-context";
import {
  invitationCacheTags,
  submitRsvp,
  submitWish,
} from "@/composition/public-invitation";

/** RSVP from a personal link: the token in the form identifies the guest. */
export async function submitRsvpAction(
  _state: GuestResponseState,
  formData: FormData,
): Promise<GuestResponseState> {
  const outcome = await submitRsvp(readFormText(formData, "accessToken"), {
    status: readFormText(formData, "status"),
    pax: readFormText(formData, "pax") || undefined,
    events: formData
      .getAll("events")
      .filter((value): value is string => typeof value === "string"),
  });
  if (outcome.kind === "rejected") {
    return { kind: "error", message: outcome.message };
  }
  // The answer is shown above the form; the guest lookup is never cached.
  refresh();
  return {
    kind: "saved",
    message:
      "Terima kasih, konfirmasi tersimpan. Kamu bisa mengubahnya kapan saja.",
  };
}

/** Bound to the invitation id so the cached wish list can be expired. */
export async function submitWishAction(
  invitationId: string,
  _state: GuestResponseState,
  formData: FormData,
): Promise<GuestResponseState> {
  const outcome = await submitWish(readFormText(formData, "accessToken"), {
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
