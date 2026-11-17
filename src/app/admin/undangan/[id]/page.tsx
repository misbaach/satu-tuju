import type { Metadata } from "next";
import { cacheLife, cacheTag } from "next/cache";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  BlockPlaceholder,
  DeferredRender,
} from "@/components/app/deferred-render";
import { PrefetchEditor } from "@/components/app/prefetch-editor";
import { BriefForm } from "@/components/workspace/brief-form";
import { WorkspaceSteps } from "@/components/workspace/invitation-steps";
import { ProductionStatusBadge } from "@/components/workspace/production-status-badge";
import { getProfileInPrivateCache, requireAdmin } from "@/composition/auth";
import { getGuestService } from "@/composition/guests";
import { PRIVATE_PAGES_TAG } from "@/composition/private-pages";
import { getProductionService } from "@/composition/production";
import { getWishService } from "@/composition/wishes";
import { adminOrderPath, editorPath } from "@/config/routes";
import { isAdmin } from "@/domain/account/profile";
import { packageScope } from "@/domain/catalog/package-scope";
import { AdminPageHeader } from "../../admin-ui";
import { saveBriefAction } from "./actions";
import { CustomerPanel, GuestsPanel } from "./invitation-panels";
import { TeamActionButton } from "./team-actions";
import { WishesPanel } from "./wishes-panel";

export const metadata: Metadata = { title: "Undangan" };

/** Blocking render (see src/app/u/[slug]/page.tsx): the data is fast, a streamed fallback is not. */
export const instant = false;

type Props = PageProps<"/admin/undangan/[id]">;

export default function AdminInvitationPage(props: Props) {
  return <AdminInvitation {...props} />;
}

/**
 * Cached per session ("use cache: private") so a row link can load it before the click
 * (on hover or touch, see IntentLink); at most 30 seconds old, and cleared by any save.
 * Null when the session is not an admin's (the page then redirects).
 */
async function loadInvitation(id: string) {
  "use cache: private";
  cacheLife({ stale: 30 });
  cacheTag(PRIVATE_PAGES_TAG);
  const admin = await getProfileInPrivateCache();
  if (!admin || !isAdmin(admin)) return null;
  const [production, guests, wishes] = await Promise.all([
    getProductionService("prefetch"),
    getGuestService("prefetch"),
    getWishService("prefetch"),
  ]);
  const [invitation, guestList, wishBook] = await Promise.all([
    production.get(admin, id),
    guests.getGuestList(admin, id, { page: 1 }),
    wishes.getWishBook(admin, id),
  ]);
  return { invitation, guestList, wishBook };
}

async function AdminInvitation({ params }: Props) {
  const { id } = await params;
  const loaded = await loadInvitation(id);
  if (!loaded) {
    await requireAdmin();
    return null;
  }
  const { invitation, guestList, wishBook } = loaded;
  if (!invitation) {
    notFound();
  }
  const { brief, order } = invitation;
  const scope = packageScope(invitation.order.featureKeys);

  return (
    <>
      <div className="mb-5">
        <WorkspaceSteps invitationId={invitation.id} current="brief" />
      </div>
      <AdminPageHeader
        eyebrow="Undangan"
        title={
          <span className="flex flex-wrap items-center gap-3">
            {brief
              ? `${brief.groom.nickname} & ${brief.bride.nickname}`
              : (invitation.coverTitle ??
                `Undangan ${order.customer.fullName || order.customer.email}`)}
            <ProductionStatusBadge status={invitation.status} />
          </span>
        }
        description={
          <>
            /{invitation.slug} · Paket {order.packageName} · Pesanan{" "}
            <Link
              href={adminOrderPath(order.id)}
              className="font-mono text-sm underline underline-offset-4"
            >
              #{order.id.slice(0, 8)}
            </Link>
          </>
        }
        actions={
          <TeamActionButton
            action="applyBrief"
            invitationId={invitation.id}
            label="Isi otomatis dari data pelanggan"
            pendingLabel="Mengisi…"
            className="sm:w-auto"
          />
        }
      />

      <PrefetchEditor />
      {/* The longest part of the page: it follows the header by a frame. */}
      <DeferredRender fallback={<BlockPlaceholder height="1400px" />}>
        <BriefForm
          invitationId={invitation.id}
          brief={invitation.briefInput}
          action={saveBriefAction}
          scope={{
            loveStory: scope.loveStory,
            videoGallery: scope.videoGallery,
          }}
          editorHref={editorPath(invitation.id)}
          aside={
            <>
              <CustomerPanel invitation={invitation} />
              <GuestsPanel
                invitation={invitation}
                guestCount={guestList?.page.total ?? 0}
                groupCount={guestList?.groups.length ?? 0}
                sendsPerGuest={scope.teamGuestEntry}
              />
            </>
          }
        />
      </DeferredRender>

      {wishBook && wishBook.wishes.length > 0 ? (
        <div className="mt-5">
          <WishesPanel invitationId={invitation.id} book={wishBook} />
        </div>
      ) : null}
    </>
  );
}
