"use client";

import { useActionState } from "react";
import { FormAlert } from "@/components/ui/form-alert";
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
}: {
  readonly action: keyof typeof ACTIONS;
  readonly invitationId: string;
  readonly label: string;
  readonly pendingLabel: string;
  readonly variant?: "primary" | "secondary";
  readonly hint?: string;
}) {
  const [state, formAction] = useActionState<TeamActionState, FormData>(
    ACTIONS[action],
    {},
  );
  return (
    <form action={formAction} className="space-y-1.5">
      <input type="hidden" name="invitationId" value={invitationId} />
      <SubmitButton variant={variant} pendingLabel={pendingLabel}>
        {label}
      </SubmitButton>
      {state.result ? (
        <FormAlert tone={state.result.ok ? "success" : "error"}>
          {state.result.message}
        </FormAlert>
      ) : hint ? (
        <p className="text-xs text-ink-soft">{hint}</p>
      ) : null}
    </form>
  );
}
