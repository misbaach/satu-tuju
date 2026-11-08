import type { ProfileRepository } from "@/application/account/profile-repository";
import {
  type FieldErrors,
  toFieldErrors,
} from "@/application/shared/validation";
import type { Profile } from "@/domain/account/profile";
import type { AuthErrorCode, AuthGateway, AuthResult } from "./auth-gateway";
import {
  type ForgotPasswordField,
  forgotPasswordSchema,
  type ResetPasswordField,
  resetPasswordSchema,
  type SignInField,
  type SignUpField,
  signInSchema,
  signUpSchema,
} from "./credentials";

export type SignInOutcome =
  | { readonly kind: "invalid"; readonly fieldErrors: FieldErrors<SignInField> }
  | { readonly kind: "failed"; readonly error: AuthErrorCode }
  | { readonly kind: "signed_in" };

export type SignUpOutcome =
  | { readonly kind: "invalid"; readonly fieldErrors: FieldErrors<SignUpField> }
  | { readonly kind: "failed"; readonly error: AuthErrorCode }
  | { readonly kind: "signed_in" }
  | { readonly kind: "confirmation_required" };

export type ForgotPasswordOutcome =
  | {
      readonly kind: "invalid";
      readonly fieldErrors: FieldErrors<ForgotPasswordField>;
    }
  | { readonly kind: "failed"; readonly error: AuthErrorCode }
  | { readonly kind: "sent" };

export type ResetPasswordOutcome =
  | {
      readonly kind: "invalid";
      readonly fieldErrors: FieldErrors<ResetPasswordField>;
    }
  | { readonly kind: "failed"; readonly error: AuthErrorCode }
  | { readonly kind: "updated" };

export interface AuthUrls {
  readonly callback: string;
  /** Callback URL that lands on the "set a new password" page after the email link. */
  readonly passwordReset: string;
}

export class AuthService {
  constructor(
    private readonly gateway: AuthGateway,
    private readonly profiles: ProfileRepository,
    private readonly urls: AuthUrls,
  ) {}

  async signIn(input: unknown): Promise<SignInOutcome> {
    const parsed = signInSchema.safeParse(input);
    if (!parsed.success) {
      return { kind: "invalid", fieldErrors: toFieldErrors(parsed.error) };
    }
    const result = await this.gateway.signInWithPassword(
      parsed.data.email,
      parsed.data.password,
    );
    return result.ok
      ? { kind: "signed_in" }
      : { kind: "failed", error: result.error };
  }

  async signUp(input: unknown): Promise<SignUpOutcome> {
    const parsed = signUpSchema.safeParse(input);
    if (!parsed.success) {
      return { kind: "invalid", fieldErrors: toFieldErrors(parsed.error) };
    }
    const result = await this.gateway.signUpWithPassword(
      parsed.data,
      this.urls.callback,
    );
    if (!result.ok) {
      return { kind: "failed", error: result.error };
    }
    return result.value.needsEmailConfirmation
      ? { kind: "confirmation_required" }
      : { kind: "signed_in" };
  }

  async requestPasswordReset(input: unknown): Promise<ForgotPasswordOutcome> {
    const parsed = forgotPasswordSchema.safeParse(input);
    if (!parsed.success) {
      return { kind: "invalid", fieldErrors: toFieldErrors(parsed.error) };
    }
    const result = await this.gateway.requestPasswordReset(
      parsed.data.email,
      this.urls.passwordReset,
    );
    return result.ok
      ? { kind: "sent" }
      : { kind: "failed", error: result.error };
  }

  async updatePassword(input: unknown): Promise<ResetPasswordOutcome> {
    const parsed = resetPasswordSchema.safeParse(input);
    if (!parsed.success) {
      return { kind: "invalid", fieldErrors: toFieldErrors(parsed.error) };
    }
    const result = await this.gateway.updatePassword(parsed.data.password);
    return result.ok
      ? { kind: "updated" }
      : { kind: "failed", error: result.error };
  }

  startGoogleSignIn(): Promise<AuthResult<string>> {
    return this.gateway.getGoogleSignInUrl(this.urls.callback);
  }

  completeSignIn(code: string): Promise<AuthResult> {
    return this.gateway.exchangeCodeForSession(code);
  }

  signOut(): Promise<AuthResult> {
    return this.gateway.signOut();
  }

  async getCurrentProfile(): Promise<Profile | null> {
    const identity = await this.gateway.getCurrentIdentity();
    if (!identity) {
      return null;
    }
    if (identity.role) {
      return {
        id: identity.id,
        email: identity.email,
        fullName: identity.fullName,
        role: identity.role,
      };
    }
    return this.profiles.findById(identity.id);
  }
}
