import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { AuthService } from "@/application/auth/auth-service";
import { ROUTES } from "@/config/routes";
import { isAdmin, type Profile } from "@/domain/account/profile";
import { env } from "@/infrastructure/env";
import { createSupabaseServerClient } from "@/infrastructure/supabase/server-client";
import { SupabaseAuthGateway } from "@/infrastructure/supabase/supabase-auth-gateway";
import { SupabaseProfileRepository } from "@/infrastructure/supabase/supabase-profile-repository";

async function buildAuthService(
  cookieWrites: "allowed" | "handled-by-proxy",
): Promise<AuthService> {
  const supabase = await createSupabaseServerClient({ cookieWrites });
  const passwordReset = new URL(ROUTES.authCallback, env.siteUrl);
  passwordReset.searchParams.set("next", ROUTES.resetPassword);
  return new AuthService(
    new SupabaseAuthGateway(supabase),
    new SupabaseProfileRepository(supabase),
    {
      callback: new URL(ROUTES.authCallback, env.siteUrl).toString(),
      passwordReset: passwordReset.toString(),
    },
  );
}

export const isGoogleSignInEnabled = env.isGoogleSignInEnabled;

/** For Server Actions and Route Handlers, which may change the session cookie. */
export function getAuthServiceForMutation(): Promise<AuthService> {
  return buildAuthService("allowed");
}

/** The signed-in user's profile, read once per request. Call inside a <Suspense> boundary. */
export const getCurrentProfile = cache(async (): Promise<Profile | null> => {
  const auth = await buildAuthService("handled-by-proxy");
  return auth.getCurrentProfile();
});

export async function requireProfile(): Promise<Profile> {
  const profile = await getCurrentProfile();
  if (!profile) {
    redirect(ROUTES.signIn);
  }
  return profile;
}

/** Only the team uses the app; other accounts are sent to the public site. */
export async function requireAdmin(): Promise<Profile> {
  const profile = await requireProfile();
  if (!isAdmin(profile)) {
    redirect(ROUTES.home);
  }
  return profile;
}

/** The customer area: admins are sent to their console. */
export async function requireCustomer(): Promise<Profile> {
  const profile = await requireProfile();
  if (isAdmin(profile)) {
    redirect(ROUTES.admin);
  }
  return profile;
}
