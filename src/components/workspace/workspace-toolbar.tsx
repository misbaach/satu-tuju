"use client";

import Link from "next/link";
import { useParams, usePathname } from "next/navigation";
import { ArrowLeftIcon } from "@/components/ui/icons";
import { adminInvitationPath } from "@/config/routes";
import { InvitationStepNav, type TeamStep } from "./invitation-steps";

/** The guest-book tabs belong to two steps: the list to guests, sending to share. */
function stepFromPath(pathname: string): TeamStep {
  return pathname.includes("/tamu/jadwal") ||
    pathname.includes("/tamu/template")
    ? "share"
    : "guests";
}

/**
 * Context bar of the team's guest-book pages. The invitation id and the active step come
 * from the URL on the client, so the layout can stay static and shared across navigations.
 */
export function WorkspaceToolbar() {
  const params = useParams();
  const pathname = usePathname();
  const invitationId = typeof params.id === "string" ? params.id : null;

  if (!invitationId) {
    return null;
  }

  return (
    <>
      <Link
        href={adminInvitationPath(invitationId)}
        aria-label="Kembali ke undangan"
        className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg text-ink-soft hover:bg-muted hover:text-ink"
      >
        <ArrowLeftIcon />
      </Link>
      <InvitationStepNav
        invitationId={invitationId}
        current={stepFromPath(pathname)}
      />
    </>
  );
}
