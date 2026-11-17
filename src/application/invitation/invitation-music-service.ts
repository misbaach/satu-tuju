import { assertAdmin, type Profile } from "@/domain/account/profile";
import {
  checkMusicFile,
  isMusicPathFor,
  MAX_MUSIC_BYTES,
  type MusicFileProblem,
} from "@/domain/invitation/music";

export interface MusicUploadTarget {
  /** Stored path ("<bucket>/<object>"). */
  readonly path: string;
  /** One-time URL the browser uploads the file to directly. */
  readonly uploadUrl: string;
}

export interface MusicStorage {
  createUploadTarget(
    invitationId: string,
    contentType: string,
  ): Promise<MusicUploadTarget>;
  /**
   * Deletes this invitation's song files except `keepPath` (the one in use, or none):
   * the replaced song, and uploads that were never attached. Best effort: a failure is
   * logged, never thrown, since the invitation itself is already right.
   */
  removeUnusedFiles(
    invitationId: string,
    keepPath: string | null,
  ): Promise<void>;
}

export interface InvitationMusicRepository {
  /** Null removes the music. */
  setMusic(invitationId: string, path: string | null): Promise<void>;
}

const FILE_PROBLEMS: Readonly<Record<MusicFileProblem, string>> = {
  type: "Gunakan file MP3, M4A, AAC, atau OGG.",
  size: `Ukuran lagu maksimal ${MAX_MUSIC_BYTES / 1024 / 1024} MB.`,
};

export type PrepareMusicOutcome =
  | { readonly kind: "ready"; readonly target: MusicUploadTarget }
  | { readonly kind: "rejected"; readonly message: string };

/**
 * Admin-only: the song is chosen with the customer and uploaded straight from the browser
 * to Storage (songs are larger than a Server Action may receive), then attached.
 */
export class InvitationMusicService {
  constructor(
    private readonly storage: MusicStorage,
    private readonly invitations: InvitationMusicRepository,
  ) {}

  async prepareUpload(
    actor: Profile,
    invitationId: string,
    file: { readonly contentType: string; readonly size: number },
  ): Promise<PrepareMusicOutcome> {
    assertAdmin(actor, "mengunggah lagu undangan");
    const problem = checkMusicFile(file);
    if (problem) {
      return { kind: "rejected", message: FILE_PROBLEMS[problem] };
    }
    return {
      kind: "ready",
      target: await this.storage.createUploadTarget(
        invitationId,
        file.contentType,
      ),
    };
  }

  /** False when the path does not belong to this invitation. */
  async attach(
    actor: Profile,
    invitationId: string,
    path: string,
  ): Promise<boolean> {
    assertAdmin(actor, "mengatur lagu undangan");
    if (!isMusicPathFor(invitationId, path)) {
      return false;
    }
    await this.invitations.setMusic(invitationId, path);
    await this.storage.removeUnusedFiles(invitationId, path);
    return true;
  }

  async remove(actor: Profile, invitationId: string): Promise<void> {
    assertAdmin(actor, "menghapus lagu undangan");
    await this.invitations.setMusic(invitationId, null);
    await this.storage.removeUnusedFiles(invitationId, null);
  }
}
