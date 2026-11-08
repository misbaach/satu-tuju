"use server";

import { redirect } from "next/navigation";
import { getAuthServiceForMutation } from "@/composition/auth";
import { ROUTES } from "@/config/routes";

export async function signOutAction(): Promise<never> {
  const auth = await getAuthServiceForMutation();
  const result = await auth.signOut();
  if (!result.ok) {
    throw new Error("Gagal keluar dari akun. Silakan coba lagi.");
  }
  redirect(ROUTES.signIn);
}
