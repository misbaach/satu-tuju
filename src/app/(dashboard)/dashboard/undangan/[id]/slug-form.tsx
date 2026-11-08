"use client";

import { useActionState } from "react";
import { FormAlert } from "@/components/ui/form-alert";
import { changeSlugAction, type SlugFormState } from "./actions";

/** The team edits the last part of the invitation link from the editor. */
export function SlugForm({
  invitationId,
  slug,
  linkPrefix,
}: {
  readonly invitationId: string;
  readonly slug: string;
  readonly linkPrefix: string;
}) {
  const [state, action, pending] = useActionState<SlugFormState, FormData>(
    changeSlugAction,
    { slug },
  );
  return (
    <form action={action} className="space-y-2">
      <input type="hidden" name="invitationId" value={invitationId} />
      <label htmlFor="invitation-slug" className="sr-only">
        Link undangan
      </label>
      <div className="flex items-center overflow-hidden rounded-lg border-2 border-ink bg-surface">
        <span className="shrink-0 border-r border-line px-2 py-2 font-mono text-xs text-ink-soft">
          {linkPrefix.replace(/^https?:\/\//, "")}
        </span>
        <input
          id="invitation-slug"
          name="slug"
          defaultValue={state.slug}
          className="min-h-10 w-full min-w-0 bg-transparent px-2 font-mono text-sm text-ink outline-none"
        />
        <button
          type="submit"
          disabled={pending}
          className="min-h-10 shrink-0 border-l-2 border-ink bg-gold px-3 text-sm font-semibold text-ink disabled:opacity-60"
        >
          {pending ? "Menyimpan…" : "Simpan link"}
        </button>
      </div>
      {state.message ? (
        <FormAlert tone={state.message.ok ? "success" : "error"}>
          {state.message.text}
        </FormAlert>
      ) : null}
    </form>
  );
}
