"use client";

import { useEffect, useId, useRef, useState } from "react";
import { CHIP, FIELD } from "@/components/customer/soft-ui";
import { insertAtCursor } from "@/components/customer/text-insert";
import {
  type PreviewValues,
  WhatsAppBubble,
} from "@/components/customer/whatsapp-preview";
import type { ShareMessageState } from "@/components/sending/share-message-state";
import {
  hasInvitationLink,
  LINK_PLACEHOLDER,
  MAX_SHARE_MESSAGE_LENGTH,
  NAME_PLACEHOLDER,
} from "@/domain/messaging/share-message";
import {
  SHARE_TEMPLATES,
  templateKeyOf,
} from "@/domain/messaging/share-templates";

const IDLE: ShareMessageState = { kind: "idle" };
const SAVE_AFTER_MS = 900;

type SaveStatus = "saved" | "waiting" | "saving" | "error";

/**
 * "Pesan WhatsApp": the message every guest receives, saved by itself a moment after
 * typing stops ("Tersimpan otomatis").
 */
export function MessagePanel({
  text,
  onTextChange,
  savedMessage,
  previewValues,
  saveAction,
}: {
  readonly text: string;
  readonly onTextChange: (text: string) => void;
  readonly savedMessage: string;
  readonly previewValues: PreviewValues;
  readonly saveAction: (
    state: ShareMessageState,
    formData: FormData,
  ) => Promise<ShareMessageState>;
}) {
  const [saved, setSaved] = useState(savedMessage);
  const [status, setStatus] = useState<SaveStatus>("saved");
  const [error, setError] = useState<string | null>(null);
  const fieldRef = useRef<HTMLTextAreaElement>(null);
  const ids = useId();
  const hasLink = hasInvitationLink(text);
  const templateKey = templateKeyOf(text);

  useEffect(() => {
    if (text === saved) {
      setStatus("saved");
      return;
    }
    setStatus("waiting");
    if (!hasInvitationLink(text) || text.length > MAX_SHARE_MESSAGE_LENGTH) {
      return;
    }
    const timer = window.setTimeout(async () => {
      setStatus("saving");
      const formData = new FormData();
      formData.set("message", text);
      const result = await saveAction(IDLE, formData);
      if (result.kind === "saved") {
        setSaved(text);
        setError(null);
      } else if (result.kind === "error") {
        setStatus("error");
        setError(result.message);
      }
    }, SAVE_AFTER_MS);
    return () => window.clearTimeout(timer);
  }, [text, saved, saveAction]);

  const insert = (token: string) => {
    const next = insertAtCursor(fieldRef.current, text, token);
    onTextChange(next.text);
    requestAnimationFrame(() => {
      fieldRef.current?.focus();
      fieldRef.current?.setSelectionRange(next.cursor, next.cursor);
    });
  };

  const statusText = {
    saved: "Tersimpan otomatis",
    waiting: hasLink ? "Menunggu selesai mengetik…" : "Belum tersimpan",
    saving: "Menyimpan…",
    error: "Gagal menyimpan",
  }[status];

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-semibold text-ink">Template pesan</p>
        <p
          aria-live="polite"
          className={`text-xs ${status === "error" ? "font-semibold text-danger" : "text-ink-soft"}`}
        >
          {statusText}
        </p>
      </div>

      <fieldset>
        <legend className="sr-only">Template</legend>
        <div className="flex flex-wrap gap-2">
          {SHARE_TEMPLATES.map((template) => (
            <button
              key={template.key}
              type="button"
              aria-pressed={templateKey === template.key}
              onClick={() => onTextChange(template.body)}
              className={`${CHIP} min-h-9 px-3`}
            >
              {template.title}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="space-y-2">
        <label htmlFor={`${ids}-text`} className="sr-only">
          Pesan WhatsApp
        </label>
        <textarea
          ref={fieldRef}
          id={`${ids}-text`}
          rows={7}
          maxLength={MAX_SHARE_MESSAGE_LENGTH}
          value={text}
          onChange={(event) => onTextChange(event.target.value)}
          aria-invalid={hasLink ? undefined : true}
          aria-describedby={`${ids}-hint`}
          className={`${FIELD} py-2.5 leading-relaxed aria-invalid:border-danger`}
        />
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-ink-soft">Sisipkan:</span>
          {[NAME_PLACEHOLDER, LINK_PLACEHOLDER].map((token) => (
            <button
              key={token}
              type="button"
              onClick={() => insert(token)}
              className={`${CHIP} min-h-9 px-3 text-xs font-semibold`}
            >
              + {token}
            </button>
          ))}
        </div>
        <p id={`${ids}-hint`} className="text-xs text-ink-soft">
          *teks* tampil tebal di WhatsApp
        </p>
        {hasLink ? null : (
          <p role="alert" className="text-sm font-medium text-danger">
            Tambahkan {LINK_PLACEHOLDER} supaya setiap tamu menerima link-nya.
          </p>
        )}
        {error ? (
          <p role="alert" className="text-sm font-medium text-danger">
            {error}
          </p>
        ) : null}
      </div>

      <div className="rounded-xl bg-[#efe7da] p-3">
        <p className="mb-2 text-xs text-ink-soft">
          Pratinjau untuk {previewValues.nama}
        </p>
        <WhatsAppBubble text={text} values={previewValues} compact />
      </div>
    </div>
  );
}
