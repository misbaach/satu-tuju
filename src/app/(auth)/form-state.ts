import type {
  ForgotPasswordField,
  ResetPasswordField,
  SignInField,
  SignUpField,
} from "@/application/auth/credentials";
import type { FieldErrors } from "@/application/shared/validation";

export interface SignInFormState {
  readonly email: string;
  readonly fieldErrors: FieldErrors<SignInField>;
  readonly error?: string;
}

export const INITIAL_SIGN_IN_STATE: SignInFormState = {
  email: "",
  fieldErrors: {},
};

export type SignUpFormField = SignUpField | "confirmPassword";

export interface SignUpFormState {
  readonly fullName: string;
  readonly email: string;
  readonly fieldErrors: FieldErrors<SignUpFormField>;
  readonly error?: string;
  readonly confirmationRequired?: boolean;
}

export const INITIAL_SIGN_UP_STATE: SignUpFormState = {
  fullName: "",
  email: "",
  fieldErrors: {},
};

export interface ForgotPasswordFormState {
  readonly email: string;
  readonly fieldErrors: FieldErrors<ForgotPasswordField>;
  readonly error?: string;
  readonly sent?: boolean;
}

export const INITIAL_FORGOT_PASSWORD_STATE: ForgotPasswordFormState = {
  email: "",
  fieldErrors: {},
};

export type ResetPasswordFormField = ResetPasswordField | "confirmPassword";

export interface ResetPasswordFormState {
  readonly fieldErrors: FieldErrors<ResetPasswordFormField>;
  readonly error?: string;
}

export const INITIAL_RESET_PASSWORD_STATE: ResetPasswordFormState = {
  fieldErrors: {},
};
