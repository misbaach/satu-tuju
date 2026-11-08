"use client";

import Link from "next/link";
import {
  adminInvitationPath,
  editorPath,
  guestListPath,
  sharePath,
} from "@/config/routes";

/** The team's tools for one invitation, in working order. */
export const TEAM_STEPS = ["brief", "content", "guests", "share"] as const;
export type TeamStep = (typeof TEAM_STEPS)[number];

export const TEAM_STEP_LABELS: Readonly<Record<TeamStep, string>> = {
  brief: "Data customer",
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

/** Step bar on the team's workspace pages (editor, guest list, share). */
export function InvitationStepNav({
  invitationId,
  current,
}: {
  readonly invitationId: string;
  readonly current: TeamStep;
}) {
  return (
    <nav aria-label="Langkah pengerjaan" className="min-w-0">
      <ol className="flex flex-wrap items-center gap-1">
        {TEAM_STEPS.map((step, index) => (
          <li key={step} className="shrink-0">
            <Link
              href={teamStepHref(step, invitationId)}
              aria-current={step === current ? "step" : undefined}
              className="relative inline-flex min-h-11 items-center gap-2 whitespace-nowrap rounded-full border border-transparent px-3 text-sm text-ink-soft transition-colors duration-150 hover:bg-muted hover:text-ink aria-[current=step]:border-ink aria-[current=step]:bg-gold-soft aria-[current=step]:font-semibold aria-[current=step]:text-ink aria-[current=step]:shadow-hard-sm"
            >
              <span
                aria-hidden="true"
                className="flex size-6 items-center justify-center rounded-full border-2 border-current text-xs font-bold"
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
