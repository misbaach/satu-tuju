import type {
  InvitationMusicRepository,
  MusicStorage,
  MusicUploadTarget,
} from "@/application/invitation/invitation-music-service";
import { MUSIC_BUCKET, MUSIC_EXTENSIONS } from "@/domain/invitation/music";
import { logError } from "@/infrastructure/logger";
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

  async removeUnusedFiles(
    invitationId: string,
    keepPath: string | null,
  ): Promise<void> {
    const bucket = this.supabase.storage.from(MUSIC_BUCKET);
    const listed = await bucket.list(invitationId);
    if (listed.error) {
      logError("music.list_failed", {
        invitationId,
        message: listed.error.message,
      });
      return;
    }
    const unused = (listed.data ?? [])
      .map((file) => `${invitationId}/${file.name}`)
      .filter((objectName) => `${MUSIC_BUCKET}/${objectName}` !== keepPath);
    if (unused.length === 0) return;
    const removed = await bucket.remove(unused);
    if (removed.error) {
      logError("music.remove_failed", {
        invitationId,
        message: removed.error.message,
      });
    }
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
