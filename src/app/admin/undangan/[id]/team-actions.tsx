"use client";

import { useActionState } from "react";
import { ActionNotice } from "@/components/ui/action-notice";
import { SubmitButton } from "@/components/ui/submit-button";
import { applyBriefAction, type TeamActionState } from "./actions";

type Action = (
  previous: TeamActionState,
  formData: FormData,
) => Promise<TeamActionState>;

const ACTIONS = {
  applyBrief: applyBriefAction,
} as const satisfies Record<string, Action>;

/** One team step as a button with its result underneath. */
export function TeamActionButton({
  action,
  invitationId,
  label,
  pendingLabel,
  variant = "secondary",
  hint,
  className = "",
}: {
  readonly action: keyof typeof ACTIONS;
  readonly invitationId: string;
  readonly label: string;
  readonly pendingLabel: string;
  readonly variant?: "primary" | "secondary";
  readonly hint?: string;
  /** Added to the button, e.g. "sm:w-auto" in a header. */
  readonly className?: string;
}) {
  const [state, formAction] = useActionState<TeamActionState, FormData>(
    ACTIONS[action],
    {},
  );
  return (
    <form action={formAction} className="space-y-1.5">
      <input type="hidden" name="invitationId" value={invitationId} />
      <SubmitButton
        variant={variant}
        pendingLabel={pendingLabel}
        className={className}
      >
        {label}
      </SubmitButton>
      {state.result ? (
        <ActionNotice
          ok={state.result.ok}
          message={state.result.message}
          from={state}
        />
      ) : hint ? (
        <p className="text-xs text-ink-soft">{hint}</p>
      ) : null}
    </form>
  );
}
