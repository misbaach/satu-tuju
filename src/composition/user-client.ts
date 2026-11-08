import "server-only";
import { cache } from "react";
import {
  type AppSupabaseClient,
  createSupabaseServerClient,
} from "@/infrastructure/supabase/server-client";

/**
 * Supabase client acting as the signed-in user, so RLS applies.
 * `render`: Server Components (cannot write cookies). `mutation`: Server Actions.
 *
 * Cached per request: pages build several services, and they can share one client
 * (one cookie read) instead of creating one per service.
 */
export const createUserClient = cache(
  (context: "render" | "mutation"): Promise<AppSupabaseClient> =>
    createSupabaseServerClient({
      cookieWrites: context === "mutation" ? "allowed" : "handled-by-proxy",
    }),
);
