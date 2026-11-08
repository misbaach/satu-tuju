"use client";

import {
  MESSAGE_KIND_LABELS,
  MESSAGE_KINDS,
  MESSAGE_LIMITS,
  type MessageKind,
} from "@/domain/messaging/message-template";
import type { TemplateDraft } from "./template-draft";

/** Status, edit limit and the kind picker of a template. */
export function TemplateMeta({
  draft,
  kind,
  onKindChange,
}: {
  readonly draft: TemplateDraft;
  readonly kind: MessageKind;
  readonly onKindChange: (kind: MessageKind) => void;
}) {
  return (
    <>
      <div className="space-y-1 text-sm">
        <p className="flex items-center gap-2 text-ink">
          <span className="text-ink-soft">Status:</span>
          {draft.id ? (
            <span className="rounded-full border border-ink bg-status-ok-soft px-2 py-0.5 text-xs font-semibold">
              Aktif
            </span>
          ) : (
            <span className="text-ink-soft">-</span>
          )}
        </p>
        <p className="text-ink-soft">
          Perubahan template WhatsApp hanya bisa dilakukan maksimal{" "}
          {MESSAGE_LIMITS.edits} kali.
        </p>
        <p className="flex items-center justify-between gap-3 text-ink">
          <span>Batas Edit</span>
          <span className="font-semibold tabular-nums">
            {draft.editCount}/{MESSAGE_LIMITS.edits}
          </span>
        </p>
      </div>

      {draft.id ? null : (
        <fieldset className="space-y-1.5">
          <legend className="text-sm font-medium text-ink">Jenis</legend>
          <div className="flex flex-wrap gap-2">
            {MESSAGE_KINDS.map((option) => (
              <label
                key={option}
                className="relative inline-flex min-h-10 cursor-pointer items-center rounded-lg border-2 border-ink bg-surface px-3 text-sm text-ink has-checked:bg-ink has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink"
              >
                <input
                  type="radio"
                  name="kind-choice"
                  checked={kind === option}
                  onChange={() => onKindChange(option)}
                  className="absolute inset-0 cursor-pointer opacity-0"
                />
                {MESSAGE_KIND_LABELS[option]}
              </label>
            ))}
          </div>
        </fieldset>
      )}
    </>
  );
}
