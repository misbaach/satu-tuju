import "server-only";
import { updateTag } from "next/cache";
import { InvitationMusicService } from "@/application/invitation/invitation-music-service";
import {
  SupabaseInvitationMusicRepository,
  SupabaseMusicStorage,
} from "@/infrastructure/supabase/supabase-music-repositories";
import { invitationCacheTags } from "./public-invitation";
import { createUserClient } from "./user-client";

export async function getInvitationMusicService(): Promise<InvitationMusicService> {
  const supabase = await createUserClient("mutation");
  return new InvitationMusicService(
    new SupabaseMusicStorage(supabase),
    new SupabaseInvitationMusicRepository(supabase),
  );
}

/** Guests hear the new song on their next visit. Server Actions only. */
export function expireInvitationPage(invitationId: string): void {
  updateTag(invitationCacheTags.byId(invitationId));
}
