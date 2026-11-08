import { Suspense } from "react";
import { AdminShell } from "@/components/app/admin-shell";
import { WorkspaceToolbar } from "@/components/workspace/workspace-toolbar";
import { signOutAction } from "../../../../actions";

/**
 * Shared chrome for the guest-book pages. Keeping the shell (and its mobile menu state)
 * mounted across "Semua tamu", "Grup tamu", reminders and templates makes those
 * navigations feel like switching tabs instead of loading a new page.
 */
export default function GuestBookLayout({
  children,
}: LayoutProps<"/dashboard/undangan/[id]/tamu">) {
  return (
    <AdminShell
      signOut={signOutAction}
      toolbar={
        <Suspense fallback={null}>
          <WorkspaceToolbar />
        </Suspense>
      }
    >
      <div className="space-y-6">{children}</div>
    </AdminShell>
  );
}
