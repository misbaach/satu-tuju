import Link from "next/link";
import { ROUTES } from "@/config/routes";

/** Also shown for invitations the user may not manage, so nothing about them leaks. */
export default function ManagedInvitationNotFound() {
  return (
    <main className="flex min-h-dvh items-center justify-center px-6 text-center">
      <div className="max-w-sm space-y-3">
        <h1 className="text-xl font-semibold text-ink">
          Undangan tidak ditemukan
        </h1>
        <p className="text-ink-soft">
          Undangan ini tidak ada atau bukan milik akun kamu.
        </p>
        <Link
          href={ROUTES.adminInvitations}
          className="font-medium text-ink underline underline-offset-4"
        >
          Kembali ke daftar undangan
        </Link>
      </div>
    </main>
  );
}
