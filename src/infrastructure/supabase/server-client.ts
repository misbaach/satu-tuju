import "server-only";
import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { env } from "@/infrastructure/env";
import {
  createFetchWithTimeout,
  REQUEST_TIMEOUTS_MS,
} from "@/infrastructure/http";
import type { Database } from "./database.types";

export type AppSupabaseClient = SupabaseClient<Database>;

/**
 * Server Components cannot set cookies, so their client is read-only: token refresh
 * happens earlier in src/proxy.ts. Server Actions and Route Handlers can write cookies
 * (sign-in, sign-out, OAuth code exchange) and must use `cookieWrites: "allowed"`.
 */
export async function createSupabaseServerClient(options: {
  cookieWrites: "allowed" | "handled-by-proxy";
  /**
   * Inside a "use cache: private" function, which may run while a link is prefetched:
   * `connection()` is not allowed there, and the cache scope already makes Date.now() safe.
   */
  inPrivateCache?: boolean;
}): Promise<AppSupabaseClient> {
  // The client checks token expiry with Date.now(); keep it out of (runtime) prerendering.
  if (!options.inPrivateCache) await connection();
  const cookieStore = await cookies();

  return createServerClient<Database>(
    env.supabaseUrl,
    env.supabasePublishableKey,
    {
      global: {
        fetch: createFetchWithTimeout(
          options.inPrivateCache
            ? REQUEST_TIMEOUTS_MS.privateRead
            : REQUEST_TIMEOUTS_MS.userAction,
        ),
      },
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: (cookiesToSet) => {
          if (options.cookieWrites === "handled-by-proxy") {
            return;
          }
          for (const { name, value, options: cookieOptions } of cookiesToSet) {
            cookieStore.set(name, value, cookieOptions);
          }
        },
      },
    },
  );
}
