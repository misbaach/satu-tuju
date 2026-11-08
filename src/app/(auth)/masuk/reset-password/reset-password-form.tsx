"use client";

import { useActionState } from "react";
import { FormAlert } from "@/components/ui/form-alert";
import { PasswordField } from "@/components/ui/password-field";
import { SubmitButton } from "@/components/ui/submit-button";
import { resetPasswordAction } from "../../actions";
import { INITIAL_RESET_PASSWORD_STATE } from "../../form-state";

export function ResetPasswordForm() {
  const [state, formAction] = useActionState(
    resetPasswordAction,
    INITIAL_RESET_PASSWORD_STATE,
  );

  return (
    <form action={formAction} noValidate className="space-y-4">
      <PasswordField
        name="password"
        label="Password baru"
        autoComplete="new-password"
        error={state.fieldErrors.password}
      />
      <PasswordField
        name="confirmPassword"
        label="Ulangi password baru"
        autoComplete="new-password"
        error={state.fieldErrors.confirmPassword}
      />
      <p className="text-xs text-ink-soft">Password minimal 8 karakter.</p>
      {state.error ? <FormAlert tone="error">{state.error}</FormAlert> : null}
      <SubmitButton pendingLabel="Menyimpan…">
        Simpan password baru
      </SubmitButton>
    </form>
  );
}
