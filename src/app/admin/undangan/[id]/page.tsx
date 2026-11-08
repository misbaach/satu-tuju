import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PrefetchEditor } from "@/components/app/prefetch-editor";
import { BUTTON_CLASSES } from "@/components/ui/button-styles";
import { ArrowLeftIcon } from "@/components/ui/icons";
import { BriefForm } from "@/components/workspace/brief-form";
import { InvitationStepNav } from "@/components/workspace/invitation-steps";
import { requireAdmin } from "@/composition/auth";
import { getGuestService } from "@/composition/guests";
import { getProductionService } from "@/composition/production";
import { getWishService } from "@/composition/wishes";
import { adminOrderPath, editorPath, ROUTES, sharePath } from "@/config/routes";
import { AdminPageHeader, Fact, Panel } from "../../admin-ui";
import { saveBriefAction } from "./actions";
import { BriefDetails } from "./brief-details";
import { GuestListPanel, ShortcutsPanel, WorkPanel } from "./invitation-panels";
import { WishesPanel } from "./wishes-panel";

export const metadata: Metadata = { title: "Undangan" };

/** Blocking render (see src/app/u/[slug]/page.tsx): the data is fast, a streamed fallback is not. */
export const instant = false;

type Props = PageProps<"/admin/undangan/[id]">;

export default function AdminInvitationPage(props: Props) {
  return <AdminInvitation {...props} />;
}

async function AdminInvitation({ params }: Props) {
  const [admin, { id }] = await Promise.all([requireAdmin(), params]);
  const [production, guests, wishes] = await Promise.all([
    getProductionService("render"),
    getGuestService("render"),
    getWishService("render"),
  ]);
  const [invitation, guestList, wishBook] = await Promise.all([
    production.get(admin, id),
    guests.getGuestList(admin, id, { page: 1 }),
    wishes.getWishBook(admin, id),
  ]);
  if (!invitation) {
    notFound();
  }
  const { brief, order } = invitation;

  return (
    <>
      <Link
        href={ROUTES.adminInvitations}
        className="mb-2 inline-flex min-h-11 items-center gap-2 text-sm text-ink-soft hover:text-ink"
      >
        <ArrowLeftIcon />
        Semua undangan
      </Link>
      <div className="mb-4">
        <InvitationStepNav invitationId={invitation.id} current="brief" />
      </div>
      <AdminPageHeader
        eyebrow="Undangan"
        title={
          brief
            ? `${brief.groom.nickname} & ${brief.bride.nickname}`
            : (invitation.coverTitle ?? "Belum ada data")
        }
        description={`/${invitation.slug} · Paket ${order.packageName}${order.themeCode ? ` · Tema ${order.themeCode}` : ""}`}
        actions={
          <>
            <Link
              href={sharePath(invitation.id)}
              className={BUTTON_CLASSES.quiet}
            >
              Kirim & pengingat
            </Link>
            <Link
              href={editorPath(invitation.id)}
              className={BUTTON_CLASSES.primary}
            >
              Buka editor
            </Link>
          </>
        }
      />

      <PrefetchEditor />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
        <div className="space-y-4">
          {brief ? (
            <BriefDetails
              brief={brief}
              submittedAt={invitation.briefSubmittedAt}
            />
          ) : null}
          <Panel title="Data customer">
            <BriefForm
              invitationId={invitation.id}
              brief={invitation.briefInput}
              action={saveBriefAction}
            />
          </Panel>
          <GuestListPanel
            invitation={invitation}
            guestCount={guestList?.page.total ?? 0}
          />
          {wishBook ? (
            <WishesPanel invitationId={invitation.id} book={wishBook} />
          ) : null}
        </div>

        <div className="space-y-4 lg:sticky lg:top-4">
          <WorkPanel invitation={invitation} />
          <ShortcutsPanel
            invitationId={invitation.id}
            guestCount={guestList?.page.total ?? 0}
            groupCount={guestList?.groups.length ?? 0}
          />
          <Panel title="Customer">
            <dl className="divide-y divide-line">
              <Fact label="Nama">{order.customer.fullName || "—"}</Fact>
              <Fact label="Email">{order.customer.email}</Fact>
              <Fact label="Pesanan">
                <Link
                  href={adminOrderPath(order.id)}
                  className="font-mono underline underline-offset-4"
                >
                  #{order.id.slice(0, 8)}
                </Link>
              </Fact>
            </dl>
          </Panel>
        </div>
      </div>
    </>
  );
}
