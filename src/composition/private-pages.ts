import "server-only";
import { updateTag } from "next/cache";

/** Tag of every "use cache: private" page loader (customer and admin areas). */
export const PRIVATE_PAGES_TAG = "private-pages";

/**
 * After a write, the signed-in user's prefetched pages must not show what was there
 * before: refresh() alone keeps cached entries, so every write also expires this tag.
 * Private entries live in the writer's own browser, so one tag for all pages is enough.
 */
export function expirePrivatePages(): void {
  try {
    updateTag(PRIVATE_PAGES_TAG);
  } catch {
    // Only Server Actions may call updateTag. Route handlers (auth callback) render no
    // private pages, so there is nothing to expire there.
  }
}
