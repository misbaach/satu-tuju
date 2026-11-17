import "server-only";
import { updateTag } from "next/cache";
import { InvitationEditorService } from "@/application/editor/invitation-editor-service";
import type { LibraryIssue } from "@/domain/editor/library";
import { logError } from "@/infrastructure/logger";
import {
  SupabaseAssetStorage,
  SupabaseEditorLibraryRepository,
  SupabaseInvitationEditorRepository,
} from "@/infrastructure/supabase/supabase-editor-repositories";
import { invitationCacheTags } from "./public-invitation";
import { type ClientContext, createUserClient } from "./user-client";

export async function getEditorService(
  context: ClientContext,
): Promise<InvitationEditorService> {
  const supabase = await createUserClient(context);
  return new InvitationEditorService(
    new SupabaseInvitationEditorRepository(supabase),
    new SupabaseEditorLibraryRepository(supabase),
    new SupabaseAssetStorage(supabase),
  );
}

/** Library rows the renderer cannot use are skipped; make them visible to whoever maintains them. */
export function reportLibraryIssues(issues: readonly LibraryIssue[]): void {
  if (issues.length > 0) {
    logError("editor.library_issues", { issues });
  }
}

/**
 * Guests must see a publish or link change on their next visit, so the cached public page
 * is expired immediately (not stale-while-revalidate). Server Actions only.
 */
export function expirePublicInvitation(
  invitationId: string,
  slugs: readonly string[],
): void {
  updateTag(invitationCacheTags.byId(invitationId));
  for (const slug of slugs) {
    updateTag(invitationCacheTags.bySlug(slug));
  }
}
