"use client";

import type { RefObject } from "react";
import { INPUT } from "@/components/ui/form-field";
import { MESSAGE_LIMITS } from "@/domain/messaging/message-template";

const MARKS = [
  { mark: "*", label: "Tebal", text: "B", className: "font-bold" },
  { mark: "_", label: "Miring", text: "I", className: "italic" },
  { mark: "~", label: "Coret", text: "S", className: "line-through" },
] as const;

/** The template body with WhatsApp formatting buttons, limits and problems. */
export function TemplateBodyField({
  body,
  bodyId,
  bodyRef,
  errors,
  problems,
  onChange,
  onEdit,
}: {
  readonly body: string;
  readonly bodyId: string;
  readonly bodyRef: RefObject<HTMLTextAreaElement | null>;
  readonly errors: Readonly<Record<string, string>>;
  readonly problems: readonly string[];
  readonly onChange: (body: string) => void;
  readonly onEdit: (before: string, after?: string) => void;
}) {
  const lineCount = body.split("\n").length;

  return (
    <div className="space-y-1.5">
      <label htmlFor={bodyId} className="block text-sm font-medium text-ink">
        Konten *
      </label>
      <div className="flex flex-wrap gap-1.5">
        {MARKS.map((item) => (
          <button
            key={item.mark}
            type="button"
            aria-label={item.label}
            title={item.label}
            onClick={() => onEdit(item.mark, item.mark)}
            className={`inline-flex size-11 items-center justify-center rounded-md border-2 border-ink bg-surface text-sm ${item.className}`}
          >
            {item.text}
          </button>
        ))}
      </div>
      <textarea
        ref={bodyRef}
        id={bodyId}
        name="body"
        rows={MESSAGE_LIMITS.lines}
        value={body}
        placeholder="Tulis pesannya di sini. Sisipkan variabel dari tombol di bawah."
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={problems.length > 0 || errors.body ? true : undefined}
        className={`${INPUT} font-mono text-sm`}
      />
      <p className="text-xs text-ink-soft">
        {body.length}/{MESSAGE_LIMITS.chars} karakter · {lineCount}/
        {MESSAGE_LIMITS.lines} baris
      </p>
      {[...problems, ...(errors.body ? [errors.body] : [])].map((problem) => (
        <p key={problem} className="text-sm text-danger">
          {problem}
        </p>
      ))}
    </div>
  );
}
