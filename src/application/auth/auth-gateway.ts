import type { Role } from "@/domain/account/profile";

export type AuthErrorCode =
  | "invalid_credentials"
  | "email_already_registered"
  | "email_not_confirmed"
  | "weak_password"
  | "rate_limited"
  | "session_missing"
  | "unexpected";

export type AuthResult<Value = undefined> =
  | { readonly ok: true; readonly value: Value }
  | { readonly ok: false; readonly error: AuthErrorCode };

export interface SignUpCredentials {
  readonly email: string;
  readonly password: string;
  readonly fullName: string;
}

/** Port for the identity provider (implemented with Supabase Auth). */
export interface AuthGateway {
  signUpWithPassword(
    credentials: SignUpCredentials,
    emailRedirectTo: string,
  ): Promise<AuthResult<{ readonly needsEmailConfirmation: boolean }>>;
  signInWithPassword(email: string, password: string): Promise<AuthResult>;
  requestPasswordReset(email: string, redirectTo: string): Promise<AuthResult>;
  /** Sets a new password for the recovery session. */
  updatePassword(password: string): Promise<AuthResult>;
  /** Returns the provider URL the browser must be sent to. */
  getGoogleSignInUrl(redirectTo: string): Promise<AuthResult<string>>;
  exchangeCodeForSession(code: string): Promise<AuthResult>;
  signOut(): Promise<AuthResult>;
  /** The signed-in user from the verified session token, or null when signed out. */
  getCurrentIdentity(): Promise<Identity | null>;
}

export interface Identity {
  readonly id: string;
  readonly email: string;
  readonly fullName: string;
  /** From the token's role claim; null when the token has none (claim hook not enabled). */
  readonly role: Role | null;
}
