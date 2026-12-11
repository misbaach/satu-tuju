import type { Metadata } from "next";
import Link from "next/link";
import { getCurrentProfile } from "@/composition/auth";
import { ROUTES } from "@/config/routes";
import { RESET_PASSWORD_MISSING_SESSION_MESSAGE } from "../../auth-messages";
import { ResetPasswordForm } from "./reset-password-form";

export const metadata: Metadata = { title: "Password Baru" };

/** The code exchange in /auth/callback must have created a session before this page. */
export const instant = false;

export default async function ResetPasswordPage() {
  const profile = await getCurrentProfile();

  if (!profile) {
    return (
      <>
        <div className="space-y-1">
          <h1 className="text-xl font-semibold text-ink">Password baru</h1>
          <p className="text-sm text-ink-soft">
            {RESET_PASSWORD_MISSING_SESSION_MESSAGE}
          </p>
        </div>
        <Link
          href={ROUTES.forgotPassword}
          className="flex min-h-11 w-full items-center justify-center rounded-lg border-2 border-ink bg-brand px-4 py-2.5 text-base font-semibold text-ink"
        >
          Minta tautan reset baru
        </Link>
      </>
    );
  }

  return (
    <>
      <div className="space-y-1">
        <h1 className="text-xl font-semibold text-ink">Buat password baru</h1>
        <p className="text-sm text-ink-soft">
          Masukkan password baru untuk akun {profile.email}.
        </p>
      </div>
      <ResetPasswordForm />
    </>
  );
}
