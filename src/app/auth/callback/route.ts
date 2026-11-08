import { type NextRequest, NextResponse } from "next/server";
import { SIGN_IN_FLOW_ERROR } from "@/app/(auth)/auth-messages";
import { getAuthServiceForMutation } from "@/composition/auth";
import { ROUTES, safeReturnPath } from "@/config/routes";

/** Landing point for Google sign-in, email-confirmation, and password-reset links. */
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  if (code) {
    const auth = await getAuthServiceForMutation();
    const result = await auth.completeSignIn(code);
    if (result.ok) {
      const next = safeReturnPath(request.nextUrl.searchParams.get("next"));
      if (next) {
        return NextResponse.redirect(new URL(next, request.url));
      }
      const profile = await auth.getCurrentProfile();
      const destination =
        profile?.role === "admin" ? ROUTES.admin : ROUTES.customer;
      return NextResponse.redirect(new URL(destination, request.url));
    }
  }
  const failure = new URL(ROUTES.signIn, request.url);
  failure.searchParams.set("error", SIGN_IN_FLOW_ERROR);
  return NextResponse.redirect(failure);
}
