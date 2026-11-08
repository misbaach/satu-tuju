import { Suspense } from "react";
import { AccountBadge } from "@/app/_shared/account-badge";
import { AdminShell } from "@/components/app/admin-shell";
import { signOutAction } from "../(dashboard)/actions";

/**
 * Admin console frame. Static chrome only; every admin page checks the role itself via
 * requireAdmin(). The team's invitation workspace pages reuse the same chrome through
 * WorkspaceShell so the team never sees the customer header while working.
 */
export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <AdminShell
      signOut={signOutAction}
      account={
        <Suspense fallback={null}>
          <AccountBadge />
        </Suspense>
      }
    >
      {children}
    </AdminShell>
  );
}
