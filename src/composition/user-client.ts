import "server-only";
import { cache } from "react";
import {
  type AppSupabaseClient,
  createSupabaseServerClient,
} from "@/infrastructure/supabase/server-client";
import { expirePrivatePages } from "./private-pages";

/**
 * `render`: Server Components (cannot write cookies). `mutation`: Server Actions.
 * `prefetch`: inside "use cache: private" loaders, whose data the client router can fetch
 * before a link is clicked (read-only, like render).
 */
export type ClientContext = "render" | "mutation" | "prefetch";

/**
 * Supabase client acting as the signed-in user, so RLS applies.
 *
 * Cached per request: pages build several services, and they can share one client
 * (one cookie read) instead of creating one per service.
 */
export const createUserClient = cache(
  (context: ClientContext): Promise<AppSupabaseClient> => {
    // Every write goes through here, so no Server Action can forget to clear the
    // prefetched pages (see private-pages.ts).
    if (context === "mutation") expirePrivatePages();
    return createSupabaseServerClient({
      cookieWrites: context === "mutation" ? "allowed" : "handled-by-proxy",
      inPrivateCache: context === "prefetch",
    });
  },
);
