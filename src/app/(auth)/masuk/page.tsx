import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { signUpPath } from "@/config/routes";
import { GoogleSignIn } from "../google-sign-in";
import { readReturnTo } from "../return-to";
import { SignInFlowError } from "../sign-in-flow-error";
import { SignInForm } from "./sign-in-form";

export const metadata: Metadata = { title: "Masuk" };

/**
 * Rendered per request: ?lanjut=… must be in the very first HTML, or a quick tap on
 * "Daftar"/"Masuk" (before the rest streams in) would lose the way back to checkout.
 */
export const instant = false;

function SignInBody({ returnTo }: { readonly returnTo: string | null }) {
  return (
    <>
      <SignInForm returnTo={returnTo} />
      <GoogleSignIn />
      <p className="text-center text-sm text-ink-soft">
        Belum punya akun?{" "}
        <Link
          href={signUpPath(returnTo ?? undefined)}
          className="font-medium text-ink underline underline-offset-4"
        >
          Daftar sekarang
        </Link>
      </p>
    </>
  );
}

export default async function SignInPage({
  searchParams,
}: PageProps<"/masuk">) {
  const returnTo = await readReturnTo(searchParams);
  return (
    <>
      <div className="space-y-1">
        <h1 className="text-xl font-semibold text-ink">Masuk</h1>
        <p className="text-sm text-ink-soft">
          Masuk untuk memesan paket, mengunggah bukti bayar, dan memantau
          progres undanganmu.
        </p>
        {returnTo?.startsWith("/akun/pesanan/baru") ? (
          <p className="text-sm text-accent">
            Setelah masuk, kamu akan kembali ke halaman konfirmasi pesanan.
          </p>
        ) : null}
      </div>
      <Suspense>
        <SignInFlowError />
      </Suspense>
      <SignInBody returnTo={returnTo} />
    </>
  );
}
