"use client";

import {
  MESSAGE_VARIABLE_LABELS,
  MESSAGE_VARIABLES,
} from "@/domain/messaging/message-template";

/** Buttons that insert a {{variable}} at the cursor. */
export function TemplateVariables({
  onInsert,
}: {
  readonly onInsert: (variable: string) => void;
}) {
  return (
    <fieldset className="space-y-1.5">
      <legend className="text-sm font-medium text-ink">
        Sisipkan variabel
      </legend>
      <div className="flex flex-wrap gap-1.5">
        {MESSAGE_VARIABLES.map((variable) => (
          <button
            key={variable}
            type="button"
            title={MESSAGE_VARIABLE_LABELS[variable]}
            onClick={() => onInsert(`{{${variable}}}`)}
            className="rounded-full border border-ink bg-paper px-2.5 py-1 font-mono text-xs text-ink hover:bg-brand-soft"
          >
            {`{{${variable}}}`}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
