import type { ReactNode } from "react";
import { AdminFrame } from "@/app/_shared/admin-frame";
import {
  type TeamStep,
  WorkspaceSteps,
} from "@/components/workspace/invitation-steps";

/**
 * Frame of the team's workspace pages for one invitation (share, and the editor's
 * fallback states): the admin console with the way back and the team's steps.
 */
export function WorkspaceShell({
  invitationId,
  current,
  children,
}: {
  readonly invitationId: string;
  readonly current: TeamStep;
  readonly children: ReactNode;
}) {
  return (
    <AdminFrame>
      <div className="space-y-5">
        <WorkspaceSteps invitationId={invitationId} current={current} />
        {children}
      </div>
    </AdminFrame>
  );
}
