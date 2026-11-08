import type { AuthError } from "@supabase/supabase-js";
import type {
  AuthErrorCode,
  AuthGateway,
  AuthResult,
  Identity,
  SignUpCredentials,
} from "@/application/auth/auth-gateway";
import { ROLES, type Role } from "@/domain/account/profile";
import { logError } from "@/infrastructure/logger";
import type { AppSupabaseClient } from "./server-client";

const KNOWN_ERRORS: Readonly<Record<string, AuthErrorCode>> = {
  invalid_credentials: "invalid_credentials",
  email_not_confirmed: "email_not_confirmed",
  weak_password: "weak_password",
  user_already_exists: "email_already_registered",
  email_exists: "email_already_registered",
  over_request_rate_limit: "rate_limited",
  over_email_send_rate_limit: "rate_limited",
  session_not_found: "session_missing",
  refresh_token_not_found: "session_missing",
};

const SUCCESS: AuthResult = { ok: true, value: undefined };

function toFailure(operation: string, error: AuthError): AuthResult<never> {
  const known = error.code ? KNOWN_ERRORS[error.code] : undefined;
  if (known) {
    return { ok: false, error: known };
  }
  logError("auth.unexpected_error", {
    operation,
    code: error.code,
    status: error.status,
    message: error.message,
  });
  return { ok: false, error: "unexpected" };
}

export class SupabaseAuthGateway implements AuthGateway {
  constructor(private readonly supabase: AppSupabaseClient) {}

  async signUpWithPassword(
    { email, password, fullName }: SignUpCredentials,
    emailRedirectTo: string,
  ): Promise<AuthResult<{ readonly needsEmailConfirmation: boolean }>> {
    const { data, error } = await this.supabase.auth.signUp({
      email,
      password,
      // read by private.handle_new_user() to fill profiles.full_name
      options: { emailRedirectTo, data: { full_name: fullName } },
    });
    if (error) {
      return toFailure("sign_up", error);
    }
    return {
      ok: true,
      value: { needsEmailConfirmation: data.session === null },
    };
  }

  async signInWithPassword(
    email: string,
    password: string,
  ): Promise<AuthResult> {
    const { error } = await this.supabase.auth.signInWithPassword({
      email,
      password,
    });
    return error ? toFailure("sign_in", error) : SUCCESS;
  }

  async requestPasswordReset(
    email: string,
    redirectTo: string,
  ): Promise<AuthResult> {
    const { error } = await this.supabase.auth.resetPasswordForEmail(email, {
      redirectTo,
    });
    return error ? toFailure("reset_password", error) : SUCCESS;
  }

  async updatePassword(password: string): Promise<AuthResult> {
    const { error } = await this.supabase.auth.updateUser({ password });
    return error ? toFailure("update_password", error) : SUCCESS;
  }

  async getGoogleSignInUrl(redirectTo: string): Promise<AuthResult<string>> {
    const { data, error } = await this.supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo, skipBrowserRedirect: true },
    });
    if (error) {
      return toFailure("google_sign_in", error);
    }
    return { ok: true, value: data.url };
  }

  async exchangeCodeForSession(code: string): Promise<AuthResult> {
    const { error } = await this.supabase.auth.exchangeCodeForSession(code);
    return error ? toFailure("exchange_code", error) : SUCCESS;
  }

  async signOut(): Promise<AuthResult> {
    const { error } = await this.supabase.auth.signOut();
    return error ? toFailure("sign_out", error) : SUCCESS;
  }

  async getCurrentIdentity(): Promise<Identity | null> {
    const { data, error } = await this.supabase.auth.getClaims();
    if (error) {
      // An invalid or expired token is treated as signed out.
      logError("auth.get_claims_failed", {
        code: error.code,
        message: error.message,
      });
      return null;
    }
    return data?.claims.sub ? toIdentity(data.claims) : null;
  }
}

function isRole(value: unknown): value is Role {
  return (ROLES as readonly unknown[]).includes(value);
}

/** Claims are verified by getClaims(); `app_role` comes from the custom access token hook. */
function toIdentity(claims: {
  sub: string;
  email?: string;
  user_metadata?: Record<string, unknown>;
  [claim: string]: unknown;
}): Identity {
  const metadata = claims.user_metadata ?? {};
  // Same fallback as private.handle_new_user(): email sign-up sets full_name, Google sets name.
  const fullName = metadata.full_name ?? metadata.name;
  return {
    id: claims.sub,
    email: claims.email ?? "",
    fullName: typeof fullName === "string" ? fullName : "",
    role: isRole(claims.app_role) ? claims.app_role : null,
  };
}
