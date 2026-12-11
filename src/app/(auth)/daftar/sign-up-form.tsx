"use client";

import Link from "next/link";
import { useActionState } from "react";
import { FormAlert } from "@/components/ui/form-alert";
import { PasswordField } from "@/components/ui/password-field";
import { SubmitButton } from "@/components/ui/submit-button";
import { TextField } from "@/components/ui/text-field";
import { ROUTES, signInPath } from "@/config/routes";
import { signUpAction } from "../actions";
import { INITIAL_SIGN_UP_STATE } from "../form-state";
import { ReturnToField } from "../return-to";

export function SignUpForm({
  returnTo,
}: {
  /** Where to go after registering (?lanjut=...). */
  readonly returnTo: string | null;
}) {
  const [state, formAction] = useActionState(
    signUpAction,
    INITIAL_SIGN_UP_STATE,
  );

  if (state.confirmationRequired) {
    return (
      <div className="space-y-4">
        <FormAlert tone="success">
          Akun dibuat. Kami mengirim tautan konfirmasi ke {state.email}. Buka
          tautan tersebut, lalu masuk.
        </FormAlert>
        <Link
          href={signInPath(returnTo ?? undefined)}
          className="flex min-h-11 w-full items-center justify-center rounded-lg border-2 border-ink bg-brand px-4 py-2.5 text-base font-semibold text-ink"
        >
          Masuk
        </Link>
      </div>
    );
  }

  return (
    <form action={formAction} noValidate className="space-y-4">
      <ReturnToField returnTo={returnTo} />
      <TextField
        name="fullName"
        label="Nama lengkap"
        autoComplete="name"
        defaultValue={state.fullName}
        error={state.fieldErrors.fullName}
      />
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
        autoComplete="new-password"
        error={state.fieldErrors.password}
      />
      <PasswordField
        name="confirmPassword"
        label="Ulangi password"
        autoComplete="new-password"
        error={state.fieldErrors.confirmPassword}
      />
      <p className="text-xs text-ink-soft">Password minimal 8 karakter.</p>
      <p className="text-xs text-ink-soft">
        Dengan mendaftar, kamu menyetujui{" "}
        <Link
          href={ROUTES.terms}
          className="font-medium text-ink underline underline-offset-4"
        >
          Syarat Layanan
        </Link>{" "}
        dan{" "}
        <Link
          href={ROUTES.privacy}
          className="font-medium text-ink underline underline-offset-4"
        >
          Kebijakan Privasi
        </Link>
        .
      </p>
      {state.error ? <FormAlert tone="error">{state.error}</FormAlert> : null}
      <SubmitButton pendingLabel="Mendaftar…">Daftar</SubmitButton>
    </form>
  );
}
