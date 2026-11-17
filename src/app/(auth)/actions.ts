"use server";

import { redirect } from "next/navigation";
import { readFormText } from "@/app/_shared/form-data";
import { getAuthServiceForMutation } from "@/composition/auth";
import { RETURN_TO_PARAM, ROUTES, safeReturnPath } from "@/config/routes";
import { isAdmin } from "@/domain/account/profile";
import {
  AUTH_ERROR_MESSAGES,
  FORGOT_PASSWORD_SENT_MESSAGE,
  SIGN_IN_FLOW_ERROR,
} from "./auth-messages";
import type {
  ForgotPasswordFormState,
  ResetPasswordFormState,
  SignInFormState,
  SignUpFormState,
} from "./form-state";

/** The page the user was heading to before signing in, or the account area. */
function afterAuth(formData: FormData): string {
  return (
    safeReturnPath(readFormText(formData, RETURN_TO_PARAM)) ?? ROUTES.customer
  );
}

export async function signInAction(
  _previous: SignInFormState,
  formData: FormData,
): Promise<SignInFormState> {
  const email = readFormText(formData, "email");
  const auth = await getAuthServiceForMutation();
  const outcome = await auth.signIn({
    email,
    password: readFormText(formData, "password"),
  });

  switch (outcome.kind) {
    case "signed_in": {
      // The team goes straight to the admin console, instead of a hop through the
      // customer area (which would also prefetch customer pages for nothing).
      const returnTo = safeReturnPath(readFormText(formData, RETURN_TO_PARAM));
      if (returnTo) return redirect(returnTo);
      const profile = await auth.getCurrentProfile();
      return redirect(
        profile && isAdmin(profile) ? ROUTES.admin : ROUTES.customer,
      );
    }
    case "invalid":
      return { email, fieldErrors: outcome.fieldErrors };
    case "failed":
      return {
        email,
        fieldErrors: {},
        error: AUTH_ERROR_MESSAGES[outcome.error],
      };
  }
}

export async function signUpAction(
  _previous: SignUpFormState,
  formData: FormData,
): Promise<SignUpFormState> {
  const fullName = readFormText(formData, "fullName");
  const email = readFormText(formData, "email");
  const password = readFormText(formData, "password");
  const confirmPassword = readFormText(formData, "confirmPassword");

  if (password !== confirmPassword) {
    return {
      fullName,
      email,
      fieldErrors: { confirmPassword: "Konfirmasi password tidak sama." },
    };
  }

  const auth = await getAuthServiceForMutation();
  const outcome = await auth.signUp({ fullName, email, password });

  switch (outcome.kind) {
    case "signed_in":
      return redirect(afterAuth(formData));
    case "confirmation_required":
      return {
        fullName,
        email,
        fieldErrors: {},
        confirmationRequired: true,
      };
    case "invalid":
      return { fullName, email, fieldErrors: outcome.fieldErrors };
    case "failed":
      return {
        fullName,
        email,
        fieldErrors: {},
        error: AUTH_ERROR_MESSAGES[outcome.error],
      };
  }
}

export async function requestPasswordResetAction(
  _previous: ForgotPasswordFormState,
  formData: FormData,
): Promise<ForgotPasswordFormState> {
  const email = readFormText(formData, "email");
  const auth = await getAuthServiceForMutation();
  const outcome = await auth.requestPasswordReset({ email });

  switch (outcome.kind) {
    case "sent":
      return {
        email,
        fieldErrors: {},
        sent: true,
      };
    case "invalid":
      return { email, fieldErrors: outcome.fieldErrors };
    case "failed":
      return {
        email,
        fieldErrors: {},
        error:
          outcome.error === "rate_limited"
            ? AUTH_ERROR_MESSAGES.rate_limited
            : FORGOT_PASSWORD_SENT_MESSAGE,
      };
  }
}

export async function resetPasswordAction(
  _previous: ResetPasswordFormState,
  formData: FormData,
): Promise<ResetPasswordFormState> {
  const password = readFormText(formData, "password");
  const confirmPassword = readFormText(formData, "confirmPassword");

  if (password !== confirmPassword) {
    return {
      fieldErrors: { confirmPassword: "Konfirmasi password tidak sama." },
    };
  }

  const auth = await getAuthServiceForMutation();
  const outcome = await auth.updatePassword({ password });

  switch (outcome.kind) {
    case "updated":
      return redirect(ROUTES.customer);
    case "invalid":
      return { fieldErrors: outcome.fieldErrors };
    case "failed":
      return {
        fieldErrors: {},
        error: AUTH_ERROR_MESSAGES[outcome.error],
      };
  }
}

export async function signInWithGoogleAction(): Promise<never> {
  const auth = await getAuthServiceForMutation();
  const result = await auth.startGoogleSignIn();
  redirect(
    result.ok ? result.value : `${ROUTES.signIn}?error=${SIGN_IN_FLOW_ERROR}`,
  );
}
