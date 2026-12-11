"use client";

import Link from "next/link";
import {
  adminInvitationPath,
  editorPath,
  guestListPath,
  ROUTES,
  sharePath,
} from "@/config/routes";

/** The team's tools for one invitation, in working order. */
export const TEAM_STEPS = ["brief", "content", "guests", "share"] as const;
export type TeamStep = (typeof TEAM_STEPS)[number];

export const TEAM_STEP_LABELS: Readonly<Record<TeamStep, string>> = {
  brief: "Data undangan",
  content: "Editor",
  guests: "Daftar tamu",
  share: "Kirim & pengingat",
};

export function teamStepHref(step: TeamStep, invitationId: string): string {
  switch (step) {
    case "brief":
      return adminInvitationPath(invitationId);
    case "content":
      return editorPath(invitationId);
    case "guests":
      return guestListPath(invitationId);
    case "share":
      return sharePath(invitationId);
  }
}

/** Step pills of the team's workspace (see the admin mockups). */
export function InvitationStepNav({
  invitationId,
  current,
}: {
  readonly invitationId: string;
  readonly current: TeamStep;
}) {
  return (
    <nav aria-label="Langkah pengerjaan" className="min-w-0">
      {/* `relative`: the screen-reader step numbers (absolutely positioned) stay inside the
          scrolling list; otherwise they widen the page on phones. */}
      <ol className="no-scrollbar relative flex items-center gap-1 overflow-x-auto">
        {TEAM_STEPS.map((step, index) => (
          <li key={step} className="shrink-0">
            <Link
              href={teamStepHref(step, invitationId)}
              prefetch
              aria-current={step === current ? "step" : undefined}
              className="inline-flex min-h-10 items-center gap-2 rounded-full border border-transparent px-3 text-sm whitespace-nowrap text-ink-soft transition-colors duration-150 hover:bg-surface hover:text-ink aria-[current=step]:border-brand aria-[current=step]:bg-brand-soft aria-[current=step]:font-semibold aria-[current=step]:text-ink"
            >
              <span
                aria-hidden="true"
                className="flex size-6 items-center justify-center rounded-full border border-current text-xs"
              >
                {index + 1}
              </span>
              <span className="sr-only">{index + 1}. </span>
              {TEAM_STEP_LABELS[step]}
            </Link>
          </li>
        ))}
      </ol>
    </nav>
  );
}

/** Top of every workspace page: the way back to the queue, then the steps. */
export function WorkspaceSteps({
  invitationId,
  current,
}: {
  readonly invitationId: string;
  readonly current: TeamStep;
}) {
  return (
    <div className="space-y-2">
      <Link
        href={ROUTES.adminInvitations}
        className="inline-flex min-h-9 items-center text-sm text-ink-soft underline underline-offset-4 hover:text-ink"
      >
        ← Semua undangan
      </Link>
      <InvitationStepNav invitationId={invitationId} current={current} />
    </div>
  );
}
