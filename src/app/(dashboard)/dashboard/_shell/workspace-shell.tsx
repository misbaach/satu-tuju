import Link from "next/link";
import { type ReactNode, Suspense } from "react";
import { AccountBadge } from "@/app/_shared/account-badge";
import { AdminShell } from "@/components/app/admin-shell";
import { ArrowLeftIcon } from "@/components/ui/icons";
import {
  InvitationStepNav,
  type TeamStep,
} from "@/components/workspace/invitation-steps";
import { adminInvitationPath } from "@/config/routes";
import { signOutAction } from "../../actions";

/**
 * Frame of the team's workspace pages for one invitation (editor, guests, share): the
 * admin console with the way back to the invitation and the team's steps. Customers no
 * longer have a workspace; these pages are the team's only.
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
  const toolbar = (
    <>
      <Link
        href={adminInvitationPath(invitationId)}
        aria-label="Kembali ke undangan"
        className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg text-ink-soft hover:bg-muted hover:text-ink"
      >
        <ArrowLeftIcon />
      </Link>
      <InvitationStepNav invitationId={invitationId} current={current} />
    </>
  );

  return (
    <AdminShell
      signOut={signOutAction}
      toolbar={toolbar}
      account={
        <Suspense fallback={null}>
          <AccountBadge />
        </Suspense>
      }
    >
      <div className="space-y-6">{children}</div>
    </AdminShell>
  );
}
