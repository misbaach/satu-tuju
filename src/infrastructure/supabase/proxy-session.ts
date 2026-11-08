import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";
import { env } from "@/infrastructure/env";
import {
  createFetchWithTimeout,
  REQUEST_TIMEOUTS_MS,
} from "@/infrastructure/http";
import type { Database } from "./database.types";

/**
 * Refreshes the Supabase session cookie before rendering, so Server Components
 * always see a valid token. Returns the response plus whether a user is signed in.
 */
export async function refreshSession(
  request: NextRequest,
): Promise<{ response: NextResponse; isSignedIn: boolean }> {
  let response = NextResponse.next({ request });

  const supabase = createServerClient<Database>(
    env.supabaseUrl,
    env.supabasePublishableKey,
    {
      global: {
        fetch: createFetchWithTimeout(REQUEST_TIMEOUTS_MS.userAction),
      },
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (cookiesToSet, headers) => {
          for (const { name, value } of cookiesToSet) {
            request.cookies.set(name, value);
          }
          response = NextResponse.next({ request });
          for (const { name, value, options } of cookiesToSet) {
            response.cookies.set(name, value, options);
          }
          for (const [key, value] of Object.entries(headers)) {
            response.headers.set(key, value);
          }
        },
      },
    },
  );

  // getClaims() validates the JWT and refreshes it when expired; do not run code between
  // client creation and this call, or users can be signed out at random.
  const { data } = await supabase.auth.getClaims();
  return { response, isSignedIn: Boolean(data?.claims.sub) };
}
