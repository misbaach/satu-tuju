"use client";

import Link from "next/link";
import { useActionState } from "react";
import { FormAlert } from "@/components/ui/form-alert";
import { PasswordField } from "@/components/ui/password-field";
import { SubmitButton } from "@/components/ui/submit-button";
import { TextField } from "@/components/ui/text-field";
import { ROUTES } from "@/config/routes";
import { signInAction } from "../actions";
import { INITIAL_SIGN_IN_STATE } from "../form-state";
import { ReturnToField } from "../return-to";

export function SignInForm({
  returnTo,
}: {
  /** Where to go after signing in (?lanjut=…). */
  readonly returnTo: string | null;
}) {
  const [state, formAction] = useActionState(
    signInAction,
    INITIAL_SIGN_IN_STATE,
  );

  return (
    <form action={formAction} noValidate className="space-y-4">
      <ReturnToField returnTo={returnTo} />
      <TextField
        name="email"
        type="email"
        label="Email"
        autoComplete="email"
        inputMode="email"
        defaultValue={state.email}
        error={state.fieldErrors.email}
      />
      <PasswordField
        name="password"
        label="Password"
        autoComplete="current-password"
        error={state.fieldErrors.password}
      />
      <div className="flex justify-end">
        <Link
          href={ROUTES.forgotPassword}
          className="text-sm font-medium text-ink underline underline-offset-4"
        >
          Lupa password?
        </Link>
      </div>
      {state.error ? <FormAlert tone="error">{state.error}</FormAlert> : null}
      <SubmitButton pendingLabel="Sedang masuk…">Masuk</SubmitButton>
    </form>
  );
}
