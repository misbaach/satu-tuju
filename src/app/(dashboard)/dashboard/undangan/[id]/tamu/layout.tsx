import { Suspense } from "react";
import { AdminFrame } from "@/app/_shared/admin-frame";
import { WorkspaceToolbar } from "@/components/workspace/workspace-toolbar";

/**
 * Shared chrome for the guest-book pages. Keeping the shell (and its mobile menu state)
 * mounted across "Semua tamu", "Grup tamu", reminders and templates makes those
 * navigations feel like switching tabs instead of loading a new page.
 */
export default function GuestBookLayout({
  children,
}: LayoutProps<"/dashboard/undangan/[id]/tamu">) {
  return (
    <AdminFrame>
      <div className="space-y-5">
        <Suspense fallback={<div className="h-[5.5rem]" />}>
          <WorkspaceToolbar />
        </Suspense>
        {children}
      </div>
    </AdminFrame>
  );
}
