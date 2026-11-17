"use client";

import { useId, useState, useTransition } from "react";
import { ConfirmActionButton } from "@/components/ui/confirm-submit-button";
import { FormAlert } from "@/components/ui/form-alert";
import { useHydrated } from "@/components/ui/use-hydrated";
import {
  attachMusicAction,
  prepareMusicUploadAction,
  removeMusicAction,
} from "./music-actions";

const BUTTON =
  "inline-flex min-h-11 cursor-pointer items-center rounded-lg border border-line bg-surface px-4 text-sm font-semibold text-ink transition-colors duration-150 hover:bg-paper";

async function uploadSong(invitationId: string, file: File): Promise<string> {
  const prepared = await prepareMusicUploadAction(invitationId, {
    contentType: file.type,
    size: file.size,
  });
  if (prepared.kind === "error") {
    return prepared.message;
  }
  const response = await fetch(prepared.uploadUrl, {
    method: "PUT",
    headers: { "content-type": file.type, "cache-control": "max-age=31536000" },
    body: file,
  });
  if (!response.ok) {
    return "Lagu gagal diunggah. Coba lagi.";
  }
  const { ok } = await attachMusicAction(invitationId, prepared.path);
  return ok ? "" : "Lagu gagal dipasang. Coba lagi.";
}

/** "Lagu undangan": admin uploads the song the customer asked for. */
export function MusicForm({
  invitationId,
  musicUrl,
}: {
  readonly invitationId: string;
  readonly musicUrl: string | null;
}) {
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();
  const inputId = useId();
  const hydrated = useHydrated();

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-lg font-bold text-ink">Lagu undangan</h2>
          <p className="text-[15px] text-ink-soft">
            {musicUrl ? "Lagu terpasang. " : "Belum ada lagu. "}
            MP3, M4A, AAC, atau OGG, maksimal 10 MB.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {musicUrl ? (
            <ConfirmActionButton
              title="Hapus lagu undangan?"
              description="Lagu latar akan dihapus dari undangan ini. Tindakan ini tidak bisa dibatalkan."
              confirmLabel="Hapus lagu"
              variant="danger"
              size="md"
              disabled={isPending}
              onConfirm={() =>
                startTransition(() => removeMusicAction(invitationId))
              }
            >
              Hapus
            </ConfirmActionButton>
          ) : null}
          <label htmlFor={inputId} className={BUTTON}>
            {isPending
              ? "Mengunggah…"
              : musicUrl
                ? "Ganti lagu"
                : "Unggah lagu"}
          </label>
          <input
            id={inputId}
            type="file"
            accept="audio/mpeg,audio/mp4,audio/x-m4a,audio/aac,audio/ogg"
            disabled={isPending || !hydrated}
            className="sr-only"
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (!file) return;
              setError("");
              startTransition(async () => {
                setError(await uploadSong(invitationId, file));
              });
            }}
          />
        </div>
      </div>
      {musicUrl ? (
        // biome-ignore lint/a11y/useMediaCaption: background music preview for the admin
        <audio controls src={musicUrl} preload="none" className="w-full" />
      ) : null}
      {error ? <FormAlert tone="error">{error}</FormAlert> : null}
    </div>
  );
}
