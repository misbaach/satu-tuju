import type { Metadata } from "next";
import Link from "next/link";
import { signInPath } from "@/config/routes";
import { GoogleSignIn } from "../google-sign-in";
import { readReturnTo } from "../return-to";
import { SignUpForm } from "./sign-up-form";

export const metadata: Metadata = { title: "Daftar Akun" };

/** Rendered per request so ?lanjut=... survives the first HTML, like /masuk. */
export const instant = false;

export default async function SignUpPage({
  searchParams,
}: PageProps<"/daftar">) {
  const returnTo = await readReturnTo(searchParams);
  return (
    <>
      <div className="space-y-1">
        <h1 className="text-xl font-semibold text-ink">Daftar akun</h1>
        <p className="text-sm text-ink-soft">
          Buat akun untuk memesan paket, mengunggah bukti bayar, mengisi data
          undangan, dan memantau progresnya.
        </p>
        {returnTo?.startsWith("/akun/pesanan/baru") ? (
          <p className="text-sm text-accent">
            Setelah mendaftar, kamu akan kembali ke halaman konfirmasi pesanan.
          </p>
        ) : null}
      </div>
      <SignUpForm returnTo={returnTo} />
      <GoogleSignIn />
      <p className="text-center text-sm text-ink-soft">
        Sudah punya akun?{" "}
        <Link
          href={signInPath(returnTo ?? undefined)}
          className="font-medium text-ink underline underline-offset-4"
        >
          Masuk
        </Link>
      </p>
    </>
  );
}
