"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState } from "react";
import { FormAlert } from "@/components/ui/form-alert";
import { SubmitButton } from "@/components/ui/submit-button";
import { useToast } from "@/components/ui/toast";
import { type ProofState, uploadProofAction } from "./actions";

const IDLE: ProofState = {};
const MAX_PROOF_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
]);

function formatBytes(bytes: number): string {
  return bytes < 1024 * 1024
    ? `${(bytes / 1024).toFixed(2)} KB`
    : `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function validateProof(file: File): string | null {
  if (!ALLOWED_TYPES.has(file.type)) {
    return "Gunakan foto JPG, PNG, WebP, atau PDF bukti transfer.";
  }
  if (file.size > MAX_PROOF_BYTES) {
    return "Ukuran file maksimal 5 MB.";
  }
  return null;
}

export function ProofUpload({
  orderId,
  submittedAt,
}: {
  readonly orderId: string;
  readonly submittedAt: string | null;
}) {
  const [state, action] = useActionState(
    uploadProofAction.bind(null, orderId),
    IDLE,
  );
  const [fileName, setFileName] = useState<string | null>(null);
  const [fileSize, setFileSize] = useState<number | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const router = useRouter();
  const { toast } = useToast();

  useEffect(() => {
    if (!state.ok) return;
    toast(state.message ?? "Bukti terkirim.");
    router.refresh();
  }, [state, router, toast]);

  return (
    <form action={action} className="space-y-3">
      <div className="space-y-2">
        <label className="flex min-h-11 w-full cursor-pointer items-center justify-between gap-3 rounded-lg border-2 border-ink bg-surface px-3 text-sm font-semibold text-ink nb-press has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink">
          <span className="min-w-0 truncate">
            {fileName ?? "Pilih file bukti transfer"}
          </span>
          <span className="shrink-0 rounded-md border-2 border-ink bg-gold-soft px-3 py-1.5 text-xs">
            Pilih file
          </span>
          <input
            id="payment-proof"
            type="file"
            name="file"
            required
            accept="image/jpeg,image/png,image/webp,application/pdf"
            aria-invalid={fileError ? true : undefined}
            aria-describedby={fileError ? "proof-error" : undefined}
            className="sr-only"
            onChange={(event) => {
              const file = event.target.files?.[0] ?? null;
              setFileName(file?.name ?? null);
              setFileSize(file?.size ?? null);
              setFileError(file ? validateProof(file) : null);
            }}
          />
        </label>
        <p className="text-xs text-ink-soft">
          JPG, PNG, WebP, atau PDF; maksimal 5 MB.
          {fileSize ? ` Dipilih: ${formatBytes(fileSize)}.` : ""}
        </p>
        {fileError ? (
          <p id="proof-error" className="text-sm text-danger">
            {fileError}
          </p>
        ) : null}
        {submittedAt ? (
          <p className="text-sm text-ink-soft">
            Bukti sebelumnya sudah diterima. Unggah ulang hanya jika diminta
            admin.
          </p>
        ) : null}
      </div>
      <div className="w-full sm:max-w-xs">
        <SubmitButton
          pendingLabel="Mengunggah…"
          disabled={!fileName || Boolean(fileError)}
        >
          {submittedAt ? "Unggah ulang bukti" : "Kirim bukti transfer"}
        </SubmitButton>
      </div>
      {state.message ? (
        <FormAlert tone={state.ok ? "success" : "error"}>
          {state.message}
        </FormAlert>
      ) : null}
    </form>
  );
}
