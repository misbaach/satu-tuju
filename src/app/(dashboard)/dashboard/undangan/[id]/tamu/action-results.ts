import { refresh } from "next/cache";
import { INVITATION_NOT_FOUND_MESSAGE } from "../invitation-messages";
import type { GuestActionState } from "./form-state";

export const NOT_FOUND: GuestActionState = {
  ok: false,
  message: INVITATION_NOT_FOUND_MESSAGE,
};

/** A save that worked: the page reloads its data and the form can reset itself. */
export function savedState(
  previous: GuestActionState,
  message: string,
): GuestActionState {
  refresh();
  return { ok: true, message, savedCount: (previous.savedCount ?? 0) + 1 };
}

/** A save the checks refused: the form shows the message and marks the fields. */
export function refusedState(
  previous: GuestActionState,
  message: string,
  fieldErrors: GuestActionState["fieldErrors"],
): GuestActionState {
  return {
    ok: false,
    message,
    ...(fieldErrors ? { fieldErrors } : {}),
    savedCount: previous.savedCount ?? 0,
  };
}
