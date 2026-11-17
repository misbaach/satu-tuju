"use client";

import { useParams, usePathname } from "next/navigation";
import { type TeamStep, WorkspaceSteps } from "./invitation-steps";

/** The guest-book tabs belong to two steps: the list to guests, sending to share. */
function stepFromPath(pathname: string): TeamStep {
  return pathname.includes("/tamu/jadwal") ||
    pathname.includes("/tamu/template")
    ? "share"
    : "guests";
}

/**
 * Steps of the team's guest-book pages. The invitation id and the active step come from
 * the URL on the client, so the layout can stay static and shared across navigations.
 */
export function WorkspaceToolbar() {
  const params = useParams();
  const pathname = usePathname();
  const invitationId = typeof params.id === "string" ? params.id : null;
  if (!invitationId) return null;
  return (
    <WorkspaceSteps
      invitationId={invitationId}
      current={stepFromPath(pathname)}
    />
  );
}
