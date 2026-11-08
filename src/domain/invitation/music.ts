/** Background music, uploaded by an admin per invitation (bucket `invitation-audio`). */
export const MUSIC_BUCKET = "invitation-audio";

/** Same limit as the bucket; about 10 minutes of 128 kbps MP3. */
export const MAX_MUSIC_BYTES = 10 * 1024 * 1024;

export const MUSIC_EXTENSIONS: Readonly<Record<string, string>> = {
  "audio/mpeg": "mp3",
  "audio/mp4": "m4a",
  "audio/x-m4a": "m4a",
  "audio/aac": "aac",
  "audio/ogg": "ogg",
};

export type MusicFileProblem = "type" | "size";

export function checkMusicFile(file: {
  readonly contentType: string;
  readonly size: number;
}): MusicFileProblem | null {
  if (!Object.hasOwn(MUSIC_EXTENSIONS, file.contentType)) return "type";
  if (file.size <= 0 || file.size > MAX_MUSIC_BYTES) return "size";
  return null;
}

/** Only files uploaded for this invitation may be attached to it. */
export function isMusicPathFor(invitationId: string, path: string): boolean {
  const prefix = `${MUSIC_BUCKET}/${invitationId}/`;
  return (
    path.startsWith(prefix) &&
    /^[A-Za-z0-9_.-]+$/.test(path.slice(prefix.length))
  );
}
