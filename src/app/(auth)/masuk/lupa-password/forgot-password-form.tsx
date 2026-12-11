"use client";

import Link from "next/link";
import { useActionState } from "react";
import { FormAlert } from "@/components/ui/form-alert";
import { SubmitButton } from "@/components/ui/submit-button";
import { TextField } from "@/components/ui/text-field";
import { ROUTES } from "@/config/routes";
import { requestPasswordResetAction } from "../../actions";
import { FORGOT_PASSWORD_SENT_MESSAGE } from "../../auth-messages";
import { INITIAL_FORGOT_PASSWORD_STATE } from "../../form-state";

export function ForgotPasswordForm() {
  const [state, formAction] = useActionState(
    requestPasswordResetAction,
    INITIAL_FORGOT_PASSWORD_STATE,
  );

  if (state.sent) {
    return (
      <div className="space-y-4">
        <FormAlert tone="success">{FORGOT_PASSWORD_SENT_MESSAGE}</FormAlert>
        <Link
          href={ROUTES.signIn}
          className="flex min-h-11 w-full items-center justify-center rounded-lg border-2 border-ink bg-brand px-4 py-2.5 text-base font-semibold text-ink"
        >
          Kembali ke halaman masuk
        </Link>
      </div>
    );
  }

  return (
    <form action={formAction} noValidate className="space-y-4">
      <TextField
        name="email"
        type="email"
        label="Email akun"
        autoComplete="email"
        inputMode="email"
        defaultValue={state.email}
        error={state.fieldErrors.email}
      />
      {state.error ? <FormAlert tone="error">{state.error}</FormAlert> : null}
      <SubmitButton pendingLabel="Mengirim…">Kirim tautan reset</SubmitButton>
      <p className="text-center text-sm text-ink-soft">
        Ingat password?{" "}
        <Link
          href={ROUTES.signIn}
          className="font-medium text-ink underline underline-offset-4"
        >
          Masuk
        </Link>
      </p>
    </form>
  );
}
