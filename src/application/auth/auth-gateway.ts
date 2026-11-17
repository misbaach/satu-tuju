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

export interface AuthGateway {
  signUpWithPassword(
    credentials: SignUpCredentials,
    emailRedirectTo: string,
  ): Promise<AuthResult<{ readonly needsEmailConfirmation: boolean }>>;
  signInWithPassword(email: string, password: string): Promise<AuthResult>;
  requestPasswordReset(email: string, redirectTo: string): Promise<AuthResult>;
  updatePassword(password: string): Promise<AuthResult>;
  getGoogleSignInUrl(redirectTo: string): Promise<AuthResult<string>>;
  exchangeCodeForSession(code: string): Promise<AuthResult>;
  signOut(): Promise<AuthResult>;
  getCurrentIdentity(): Promise<Identity | null>;
}

export interface Identity {
  readonly id: string;
  readonly email: string;
  readonly fullName: string;
  readonly role: Role | null;
}
