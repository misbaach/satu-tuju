import Link from "next/link";
import { Suspense } from "react";
import { AccountBadge } from "@/app/_shared/account-badge";
import { signOutAction } from "@/app/(dashboard)/actions";
import { NavLink } from "@/components/app/nav-link";
import { SidebarShell } from "@/components/app/sidebar-shell";
import {
  ExternalIcon,
  EyeIcon,
  FileIcon,
  LayersIcon,
  ReceiptIcon,
} from "@/components/ui/icons";
import { getConsultationChatUrl } from "@/composition/catalog";
import {
  customerInvitationsPath,
  customerPackagesPath,
  ROUTES,
} from "@/config/routes";

/** Customer area: order, pay, send the data, and follow the invitation. */
export default function CustomerLayout({ children }: LayoutProps<"/">) {
  const helpUrl = getConsultationChatUrl();
  return (
    <SidebarShell
      homeHref={ROUTES.customer}
      area="Akun"
      navLabel="Akun customer"
      nav={
        <>
          <NavLink
            prefetch
            href={ROUTES.customer}
            exact
            alsoActiveFor={[`${ROUTES.customer}/pesanan`]}
            variant="sidebar"
          >
            <ReceiptIcon />
            Pesanan
          </NavLink>
          <NavLink prefetch href={customerInvitationsPath} variant="sidebar">
            <FileIcon />
            Undangan
          </NavLink>
          <NavLink prefetch href={customerPackagesPath} variant="sidebar">
            <LayersIcon />
            Paket
          </NavLink>
        </>
      }
      account={
        <Suspense fallback={null}>
          <AccountBadge />
        </Suspense>
      }
      footer={
        <>
          <Link
            href={ROUTES.gallery}
            className="flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium text-ink-soft transition-colors duration-150 hover:bg-muted hover:text-ink"
          >
            <EyeIcon size={18} />
            Lihat contoh
          </Link>
          {helpUrl ? (
            <a
              href={helpUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium text-ink-soft transition-colors duration-150 hover:bg-muted hover:text-ink"
            >
              <ExternalIcon />
              Bantuan
              <span className="sr-only"> lewat WhatsApp (tab baru)</span>
            </a>
          ) : null}
        </>
      }
      signOut={signOutAction}
      bottomNav={[
        {
          href: ROUTES.customer,
          label: "Pesanan",
          icon: <ReceiptIcon />,
          exact: true,
          alsoActiveFor: [`${ROUTES.customer}/pesanan`],
        },
        {
          href: customerInvitationsPath,
          label: "Undangan",
          icon: <FileIcon />,
        },
        {
          href: customerPackagesPath,
          label: "Paket",
          icon: <LayersIcon />,
        },
      ]}
    >
      <div className="mx-auto w-full max-w-6xl">{children}</div>
    </SidebarShell>
  );
}
