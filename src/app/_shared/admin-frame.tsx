import { type ReactNode, Suspense } from "react";
import { signOutAction } from "@/app/(dashboard)/actions";
import { AdminShell } from "@/components/app/admin-shell";
import { AccountBadge } from "./account-badge";
import { OrdersBadge } from "./orders-badge";

/** The admin shell with the signed-in admin and the waiting-orders count streamed in. */
export function AdminFrame({ children }: { readonly children: ReactNode }) {
  return (
    <AdminShell
      signOut={signOutAction}
      account={
        <Suspense fallback={null}>
          <AccountBadge />
        </Suspense>
      }
      ordersBadge={
        <Suspense fallback={null}>
          <OrdersBadge />
        </Suspense>
      }
    >
      {children}
    </AdminShell>
  );
}
