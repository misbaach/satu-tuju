"use client";

import { useActionState } from "react";
import { ActionNotice } from "@/components/ui/action-notice";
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
      <div className="flex items-center gap-1 rounded-xl border border-line bg-surface py-1 pr-1 pl-3 focus-within:border-ink focus-within:ring-2 focus-within:ring-brand/40">
        <span
          title={linkPrefix}
          className="shrink-0 font-mono text-sm text-ink-soft"
        >
          {linkPrefix.replace(/^https?:\/\/[^/]+/, "")}
        </span>
        <input
          id="invitation-slug"
          name="slug"
          defaultValue={state.slug}
          className="min-h-9 w-full min-w-0 bg-transparent px-1 font-mono text-sm text-ink outline-none"
        />
        <button
          type="submit"
          disabled={pending}
          className="min-h-9 shrink-0 rounded-lg bg-brand px-3 text-sm font-semibold whitespace-nowrap text-ink disabled:opacity-60"
        >
          {pending ? "Menyimpan…" : "Simpan link"}
        </button>
      </div>
      {state.message ? (
        <ActionNotice
          ok={state.message.ok}
          message={state.message.text}
          from={state}
        />
      ) : null}
    </form>
  );
}
