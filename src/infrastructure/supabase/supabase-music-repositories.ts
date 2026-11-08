import type {
  InvitationMusicRepository,
  MusicStorage,
  MusicUploadTarget,
} from "@/application/invitation/invitation-music-service";
import { MUSIC_BUCKET, MUSIC_EXTENSIONS } from "@/domain/invitation/music";
import { failure } from "./failure";
import type { AppSupabaseClient } from "./server-client";

export class SupabaseMusicStorage implements MusicStorage {
  constructor(private readonly supabase: AppSupabaseClient) {}

  async createUploadTarget(
    invitationId: string,
    contentType: string,
  ): Promise<MusicUploadTarget> {
    // Random object name, as for images: the bucket is public.
    const extension = MUSIC_EXTENSIONS[contentType] ?? "bin";
    const objectName = `${invitationId}/${crypto.randomUUID()}.${extension}`;
    const { data, error } = await this.supabase.storage
      .from(MUSIC_BUCKET)
      .createSignedUploadUrl(objectName);
    if (error) {
      throw failure("menyiapkan unggah lagu", error.message, error);
    }
    return { path: `${MUSIC_BUCKET}/${objectName}`, uploadUrl: data.signedUrl };
  }
}

export class SupabaseInvitationMusicRepository
  implements InvitationMusicRepository
{
  constructor(private readonly supabase: AppSupabaseClient) {}

  async setMusic(invitationId: string, path: string | null): Promise<void> {
    const { error } = await this.supabase.rpc("set_invitation_music", {
      p_invitation_id: invitationId,
      // Leaving the path out removes the music.
      ...(path ? { p_music_path: path } : {}),
    });
    if (error) {
      throw failure("mengatur lagu undangan", error.message, error);
    }
  }
}
