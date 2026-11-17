"use client";

import { useEffect } from "react";
import { FormAlert } from "./form-alert";
import { useOptionalToast } from "./toast";

/**
 * The outcome of a form action. Success appears as a bubble (toast) that goes away by
 * itself; an error stays next to the form, where it can be fixed. `from` is the action
 * state object: a new one means a new outcome, even with the same text.
 */
export function ActionNotice({
  ok,
  message,
  from,
}: {
  /** Missing counts as an error. */
  readonly ok: boolean | undefined;
  readonly message: string;
  readonly from: unknown;
}) {
  const notify = useOptionalToast();

  useEffect(() => {
    if (ok && from && notify) notify.toast(message, "success");
  }, [ok, message, from, notify]);

  if (ok && notify) return null;
  return <FormAlert tone={ok ? "success" : "error"}>{message}</FormAlert>;
}
