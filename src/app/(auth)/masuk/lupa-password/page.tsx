import type { Metadata } from "next";
import { ForgotPasswordForm } from "./forgot-password-form";

export const metadata: Metadata = { title: "Lupa Password" };

export default function ForgotPasswordPage() {
  return (
    <>
      <div className="space-y-1">
        <h1 className="text-xl font-semibold text-ink">Lupa password</h1>
        <p className="text-sm text-ink-soft">
          Masukkan email akunmu. Kami akan mengirim tautan untuk membuat
          password baru.
        </p>
      </div>
      <ForgotPasswordForm />
    </>
  );
}
