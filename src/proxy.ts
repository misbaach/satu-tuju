import { type NextRequest, NextResponse } from "next/server";
import { PROTECTED_PREFIXES, signInPath } from "@/config/routes";
import { refreshSession } from "@/infrastructure/supabase/proxy-session";

export async function proxy(request: NextRequest) {
  const { response, isSignedIn } = await refreshSession(request);

  // Optimistic redirect only; pages still verify the session via requireProfile().
  const { pathname } = request.nextUrl;
  const isProtected = PROTECTED_PREFIXES.some((prefix) =>
    pathname.startsWith(prefix),
  );
  if (isProtected && !isSignedIn) {
    // Come back here after signing in (e.g. from "Pesan paket ini").
    const returnTo = `${pathname}${request.nextUrl.search}`;
    return NextResponse.redirect(new URL(signInPath(returnTo), request.url));
  }
  return response;
}

export const config = {
  // Public pages need no session refresh. Keeping the proxy off them saves a Supabase
  // round trip on every marketing, gallery and auth page.
  matcher: [
    "/dashboard",
    "/dashboard/:path*",
    "/admin",
    "/admin/:path*",
    "/akun",
    "/akun/:path*",
  ],
};
