import type { Metadata } from "next";
import { cacheLife, cacheTag } from "next/cache";
import { notFound } from "next/navigation";
import { InvitationHeader } from "@/components/customer/invitation-header";
import { AutoRefresh } from "@/components/customer/refresh-stamp";
import { getCustomerInPrivateCache, requireCustomer } from "@/composition/auth";
import {
  getInvitationDataChatUrl,
  getInvitationHelpChatUrl,
  getInvitationRevisionChatUrl,
} from "@/composition/catalog";
import { getGuestService } from "@/composition/guests";
import { PRIVATE_PAGES_TAG } from "@/composition/private-pages";
import { getProductionService } from "@/composition/production";
import { toSiteUrl } from "@/composition/site";
import { getWishService } from "@/composition/wishes";
import { customerGuestBookPath, customerResponsesPath } from "@/config/routes";
import { briefChecklist } from "@/domain/invitation/brief-checklist";
import {
  GUEST_NAME_PARAM,
  opensWithoutGuestToken,
} from "@/domain/invitation/invitation-link";
import { whatsAppUrlFor } from "@/domain/messaging/whatsapp-link";
import { redirectUnknownInvitation } from "./invitation-link";
import { LaunchChecklist } from "./launch-checklist";
import { eventFacts, headerPropsFrom, loadOverview } from "./overview";
import {
  DataCard,
  HelpCard,
  LinksCard,
  ProgressSteps,
  RecentResponses,
  StatusCard,
  SummaryStats,
} from "./summary";

export const metadata: Metadata = { title: "Ringkasan undangan" };

/** Blocking render: this page waits for its data (prefetched from the links). */
export const instant = false;

type Props = PageProps<"/akun/undangan/[slug]">;

/**
 * Cached per session ("use cache: private") so the menu link can load it before the
 * click; at most 30 seconds old, and cleared by any save. Null when the session is not a
 * customer's (the page then redirects).
 */
async function loadSummary(slug: string) {
  "use cache: private";
  cacheLife({ stale: 30 });
  cacheTag(PRIVATE_PAGES_TAG);
  const customer = await getCustomerInPrivateCache();
  if (!customer) return null;
  const [production, guests, wishes] = await Promise.all([
    getProductionService("prefetch"),
    getGuestService("prefetch"),
    getWishService("prefetch"),
  ]);
  return {
    overview: await loadOverview(customer, slug, {
      production,
      guests,
      wishes,
    }),
  };
}

/** "Kirim tes": the shared link greeting the couple, to check how it looks. */
function testMessageUrl(publicUrl: string, partner: string): string {
  const link = `${publicUrl}?${GUEST_NAME_PARAM}=${encodeURIComponent(partner)}`;
  return whatsAppUrlFor(
    null,
    `Tes kirim undangan kita. Coba buka dan cek tampilannya:\n${link}`,
  );
}

export default async function CustomerInvitationPage({ params }: Props) {
  const { slug } = await params;
  const loaded = await loadSummary(slug);
  if (!loaded) {
    await requireCustomer();
    notFound();
  }
  const { overview } = loaded;
  if (!overview) {
    return redirectUnknownInvitation(slug);
  }
  const { invitation, stats, sentCount } = overview;
  const basic = opensWithoutGuestToken(invitation.linkMode);
  const live = invitation.publishedAt !== null;
  const shareUrl = toSiteUrl(`/u/${invitation.slug}`);
  const header = headerPropsFrom(overview, shareUrl);
  const event = eventFacts(invitation, overview.now);
  const checklist = briefChecklist({
    includesPhotos: invitation.order.includesPhotos,
  });
  const link = `/${invitation.slug}`;
  const guestHref = customerGuestBookPath(invitation.slug);

  return (
    <div className="space-y-5">
      <InvitationHeader {...header} current="summary" />
      {/* While the team works the page keeps itself current; once live, it is quiet. */}
      {live ? null : <AutoRefresh every={15} />}

      <SummaryStats overview={overview} event={event} basic={basic} />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
        <div className="space-y-4">
          {live ? (
            basic ? (
              <LaunchChecklist
                slug={invitation.slug}
                testUrl={testMessageUrl(
                  shareUrl,
                  invitation.brief ? header.title : "Tes",
                )}
                guestHref={guestHref}
                sentAll={stats.total > 0 && sentCount >= stats.total}
              />
            ) : null
          ) : (
            <ProgressSteps
              invitation={invitation}
              checklist={checklist}
              dataChatHref={getInvitationDataChatUrl(link, checklist)}
            />
          )}
          <DataCard
            invitation={invitation}
            event={event}
            publicUrl={live ? shareUrl : null}
            revisionHref={
              invitation.brief ? getInvitationRevisionChatUrl(link) : null
            }
          />
          <RecentResponses
            wishes={overview.wishes}
            allHref={customerResponsesPath(invitation.slug)}
          />
        </div>
        <aside className="space-y-4 lg:sticky lg:top-24">
          <StatusCard invitation={invitation} />
          <LinksCard basic={basic} />
          <HelpCard helpHref={getInvitationHelpChatUrl(invitation.slug)} />
        </aside>
      </div>
    </div>
  );
}
