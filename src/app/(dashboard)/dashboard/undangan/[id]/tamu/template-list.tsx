"use client";

import { useCallback, useState, useTransition } from "react";
import type { MessageTemplate } from "@/application/messaging/messaging-repository";
import { BUTTON_CLASSES } from "@/components/ui/button-styles";
import { PencilIcon, PlusIcon, TrashIcon } from "@/components/ui/icons";
import {
  BUILTIN_TEMPLATES,
  MESSAGE_KIND_LABELS,
  MESSAGE_KINDS,
} from "@/domain/messaging/message-template";
import type { MessageBase } from "@/domain/messaging/message-values";
import { deleteTemplateAction } from "./message-actions";
import type { TemplateDraft } from "./template-draft";
import { TemplateEditor } from "./template-editor";

const SMALL =
  "inline-flex min-h-9 items-center gap-1.5 rounded-md border-2 border-ink bg-surface px-3 text-sm font-semibold text-ink hover:bg-brand-soft";

function Card({
  title,
  body,
  badge,
  children,
}: {
  readonly title: string;
  readonly body: string;
  readonly badge: string;
  readonly children: React.ReactNode;
}) {
  return (
    <li className="nb-card flex flex-col gap-3 p-4">
      <div className="flex items-start justify-between gap-2">
        <p className="font-semibold text-ink">{title}</p>
        <span className="shrink-0 rounded-full border border-ink bg-paper px-2 py-0.5 text-xs text-ink-soft">
          {badge}
        </span>
      </div>
      <p className="line-clamp-4 font-mono text-xs whitespace-pre-line text-ink-soft">
        {body}
      </p>
      <div className="mt-auto flex flex-wrap gap-2">{children}</div>
    </li>
  );
}

/**
 * Every template by kind: the built-in ones (start a copy from them) and the team's own
 * (change or delete). "Tambah template" opens the editor.
 */
export function TemplateList({
  invitationId,
  templates,
  base,
  sender,
}: {
  readonly invitationId: string;
  readonly templates: readonly MessageTemplate[];
  readonly base: MessageBase;
  readonly sender: string;
}) {
  const [draft, setDraft] = useState<TemplateDraft | null>(null);
  const [deleting, startDelete] = useTransition();
  const close = useCallback(() => setDraft(null), []);

  const remove = (template: MessageTemplate) => {
    if (!window.confirm(`Hapus template "${template.title}"?`)) return;
    const formData = new FormData();
    formData.set("invitationId", invitationId);
    formData.set("templateId", template.id);
    startDelete(() => deleteTemplateAction(formData));
  };

  return (
    <div className="space-y-8">
      <button
        type="button"
        onClick={() =>
          setDraft({
            id: null,
            kind: "invitation",
            title: "",
            body: "",
            editCount: 0,
          })
        }
        className={BUTTON_CLASSES.primary}
      >
        <PlusIcon />
        Tambah template
      </button>

      {MESSAGE_KINDS.map((kind) => (
        <section key={kind} className="space-y-3">
          <h2 className="text-lg font-bold text-ink">
            {MESSAGE_KIND_LABELS[kind]}
          </h2>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {templates
              .filter((template) => template.kind === kind)
              .map((template) => (
                <Card
                  key={template.id}
                  title={template.title}
                  body={template.body}
                  badge="Buatan tim"
                >
                  <button
                    type="button"
                    onClick={() => setDraft(template)}
                    className={SMALL}
                  >
                    <PencilIcon />
                    Ubah
                  </button>
                  <button
                    type="button"
                    disabled={deleting}
                    onClick={() => remove(template)}
                    aria-label={`Hapus template ${template.title}`}
                    className={`${SMALL} text-danger`}
                  >
                    <TrashIcon />
                  </button>
                </Card>
              ))}
            {BUILTIN_TEMPLATES.filter((template) => template.kind === kind).map(
              (template) => (
                <Card
                  key={template.key}
                  title={template.title}
                  body={template.body}
                  badge="Bawaan"
                >
                  <button
                    type="button"
                    onClick={() =>
                      setDraft({
                        id: null,
                        kind,
                        title: template.title,
                        body: template.body,
                        editCount: 0,
                      })
                    }
                    className={SMALL}
                  >
                    Salin & ubah
                  </button>
                </Card>
              ),
            )}
          </ul>
        </section>
      ))}

      {draft ? (
        <TemplateEditor
          key={draft.id ?? `new-${draft.title}`}
          invitationId={invitationId}
          draft={draft}
          base={base}
          sender={sender}
          onClose={close}
        />
      ) : null}
    </div>
  );
}
