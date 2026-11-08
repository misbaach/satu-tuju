import Link from "next/link";
import type { ReactNode } from "react";
import {
  FileIcon,
  GlobeIcon,
  GridIcon,
  LayersIcon,
  ReceiptIcon,
} from "@/components/ui/icons";
import { ROUTES } from "@/config/routes";
import { NavLink } from "./nav-link";
import { SidebarShell } from "./sidebar-shell";

function SectionLinks() {
  return (
    <>
      <NavLink href={ROUTES.admin} exact variant="sidebar">
        <GridIcon />
        Ringkasan
      </NavLink>
      <NavLink href={ROUTES.adminOrders} variant="sidebar">
        <ReceiptIcon />
        Pesanan
      </NavLink>
      <NavLink
        href={ROUTES.adminInvitations}
        alsoActiveFor={[`${ROUTES.dashboard}/undangan`]}
        variant="sidebar"
      >
        <FileIcon />
        Undangan
      </NavLink>
      <NavLink href={ROUTES.adminLibrary} variant="sidebar">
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
  toolbar,
  children,
}: {
  readonly signOut: () => Promise<void>;
  /** Signed-in identity; the admin layout/workspace supplies it from the app layer. */
  readonly account?: ReactNode;
  /** Context bar under the header, e.g. the invitation steps. */
  readonly toolbar?: ReactNode;
  readonly children: ReactNode;
}) {
  return (
    <SidebarShell
      homeHref={ROUTES.admin}
      area="Admin"
      navLabel="Menu admin"
      searchAction={ROUTES.adminSearch}
      nav={<SectionLinks />}
      account={account}
      footer={
        <Link
          href={ROUTES.home}
          // Rarely used from the console; no need to prefetch the public site.
          prefetch={false}
          className="flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium text-ink-soft transition-colors duration-150 hover:bg-muted hover:text-ink"
        >
          <GlobeIcon />
          Lihat situs
        </Link>
      }
      signOut={signOut}
      toolbar={toolbar}
    >
      {children}
    </SidebarShell>
  );
}
