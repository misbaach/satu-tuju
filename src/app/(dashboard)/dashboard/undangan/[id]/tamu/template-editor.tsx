"use client";

import { useActionState, useEffect, useId, useRef, useState } from "react";
import { SUBMIT_BUTTON } from "@/components/ui/button-styles";
import { FormAlert } from "@/components/ui/form-alert";
import { INPUT } from "@/components/ui/form-field";
import {
  MESSAGE_LIMITS,
  messageProblems,
  previewValues,
  renderMessage,
} from "@/domain/messaging/message-template";
import type { MessageBase } from "@/domain/messaging/message-values";
import { Modal } from "../form-ui";
import { saveTemplateAction } from "./message-actions";
import { TemplateBodyField } from "./template-body-field";
import type { TemplateDraft } from "./template-draft";
import { TemplateMeta } from "./template-meta";
import { TemplateVariables } from "./template-variables";
import { WhatsAppPreview } from "./whatsapp-preview";

/**
 * "WhatsApp Template": title and content with formatting and variables on the right, and
 * how a guest will see it on the left. Within WhatsApp's limits.
 */
export function TemplateEditor({
  invitationId,
  draft,
  base,
  sender,
  onClose,
}: {
  readonly invitationId: string;
  readonly draft: TemplateDraft;
  /** The customer's names, date, time and place, for the preview. */
  readonly base: MessageBase;
  readonly sender: string;
  readonly onClose: () => void;
}) {
  const [state, formAction, pending] = useActionState(saveTemplateAction, {});
  const [kind, setKind] = useState(draft.kind);
  const [title, setTitle] = useState(draft.title);
  const [body, setBody] = useState(draft.body);
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const formId = useId();
  const bodyId = useId();
  const errors = state.fieldErrors ?? {};
  const problems = body.trim() ? messageProblems(body) : [];
  const editLimitReached = draft.editCount >= MESSAGE_LIMITS.edits;

  useEffect(() => {
    if (state.ok) onClose();
  }, [state, onClose]);

  /** Wraps the selection in a WhatsApp mark, or inserts text at the cursor. */
  const edit = (before: string, after = "") => {
    const area = bodyRef.current;
    if (!area) return;
    const { selectionStart: start, selectionEnd: end } = area;
    const next = `${body.slice(0, start)}${before}${body.slice(start, end)}${after}${body.slice(end)}`;
    setBody(next);
    requestAnimationFrame(() => {
      area.focus();
      area.setSelectionRange(start + before.length, end + before.length);
    });
  };

  const preview = renderMessage(body, previewValues(base, title));

  return (
    <Modal
      title="WhatsApp Template"
      onClose={onClose}
      footer={
        <div className="flex justify-end">
          <button
            type="submit"
            form={formId}
            disabled={pending || problems.length > 0 || editLimitReached}
            className={SUBMIT_BUTTON}
          >
            Simpan
          </button>
        </div>
      }
    >
      <div className="grid gap-5 md:grid-cols-2">
        <div className="order-2 space-y-2 md:order-1">
          <p className="text-sm font-medium text-ink">Pratinjau</p>
          <WhatsAppPreview sender={sender} text={preview} />
        </div>
        <form
          id={formId}
          action={formAction}
          noValidate
          className="order-1 space-y-4 md:order-2"
        >
          <input type="hidden" name="invitationId" value={invitationId} />
          {draft.id ? (
            <input type="hidden" name="templateId" value={draft.id} />
          ) : null}
          <input type="hidden" name="kind" value={kind} />

          <TemplateMeta draft={draft} kind={kind} onKindChange={setKind} />

          <div className="space-y-1">
            <label
              htmlFor={`${formId}-title`}
              className="block text-sm font-medium text-ink"
            >
              Judul *
            </label>
            <input
              id={`${formId}-title`}
              name="title"
              maxLength={MESSAGE_LIMITS.title}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              aria-invalid={errors.title ? true : undefined}
              className={INPUT}
            />
            {errors.title ? (
              <p className="text-sm text-danger">{errors.title}</p>
            ) : null}
          </div>

          <TemplateBodyField
            body={body}
            bodyId={bodyId}
            bodyRef={bodyRef}
            errors={errors}
            problems={problems}
            onChange={setBody}
            onEdit={edit}
          />

          <TemplateVariables onInsert={(variable) => edit(variable)} />

          {editLimitReached ? (
            <FormAlert tone="error">
              Batas edit {MESSAGE_LIMITS.edits} kali sudah tercapai. Buat
              template baru untuk melanjutkan.
            </FormAlert>
          ) : null}
          {state.message && !state.ok ? (
            <FormAlert tone="error">{state.message}</FormAlert>
          ) : null}
        </form>
      </div>
    </Modal>
  );
}
