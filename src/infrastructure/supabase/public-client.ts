import "server-only";
import { createClient } from "@supabase/supabase-js";
import { env } from "@/infrastructure/env";
import {
  createFetchWithTimeout,
  REQUEST_TIMEOUTS_MS,
} from "@/infrastructure/http";
import type { Database } from "./database.types";
import type { AppSupabaseClient } from "./server-client";

/**
 * Anonymous client with no cookies or session, so results can be cached and shared
 * between visitors. Only use it for data that is safe for anyone to read.
 */
export function createSupabasePublicClient(): AppSupabaseClient {
  return createClient<Database>(env.supabaseUrl, env.supabasePublishableKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    global: {
      fetch: createFetchWithTimeout(REQUEST_TIMEOUTS_MS.publicRead),
    },
  });
}

export const PUBLIC_STORAGE_BASE_URL = new URL(
  "/storage/v1/object/public/",
  env.supabaseUrl,
).toString();
