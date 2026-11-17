import type { ReactNode } from "react";
import {
  FileIcon,
  GridIcon,
  LayersIcon,
  ReceiptIcon,
} from "@/components/ui/icons";
import { ROUTES } from "@/config/routes";
import { NavLink } from "./nav-link";
import { SidebarShell } from "./sidebar-shell";
import { uiSans } from "./ui-font";

function SectionLinks({ ordersBadge }: { readonly ordersBadge?: ReactNode }) {
  return (
    <>
      <NavLink href={ROUTES.admin} exact variant="sidebar" prefetch>
        <GridIcon />
        Ringkasan
      </NavLink>
      <NavLink
        href={ROUTES.adminOrders}
        variant="sidebar"
        prefetch
        badge={ordersBadge}
      >
        <ReceiptIcon />
        Pesanan
      </NavLink>
      <NavLink
        href={ROUTES.adminInvitations}
        alsoActiveFor={[`${ROUTES.dashboard}/undangan`]}
        variant="sidebar"
        prefetch
      >
        <FileIcon />
        Undangan
      </NavLink>
      <NavLink href={ROUTES.adminLibrary} variant="sidebar" prefetch>
        <LayersIcon />
        Perpustakaan
      </NavLink>
    </>
  );
}

/**
 * Chrome of the admin console and the team's invitation workspace: sidebar on large
 * screens, drawer on phones. Sessions are still checked by every page through
 * requireAdmin(); this only draws the frame.
 */
export function AdminShell({
  signOut,
  account,
  ordersBadge,
  children,
}: {
  readonly signOut: () => Promise<void>;
  /** Signed-in identity; the admin layout/workspace supplies it from the app layer. */
  readonly account?: ReactNode;
  /** Orders waiting for the admin, next to "Pesanan" (streamed). */
  readonly ordersBadge?: ReactNode;
  readonly children: ReactNode;
}) {
  return (
    <div className={uiSans.variable}>
      <SidebarShell
        homeHref={ROUTES.admin}
        siteHref={ROUTES.home}
        area="Admin"
        navLabel="Menu admin"
        searchAction={ROUTES.adminSearch}
        nav={<SectionLinks ordersBadge={ordersBadge} />}
        account={account}
        signOut={signOut}
      >
        {children}
      </SidebarShell>
    </div>
  );
}
