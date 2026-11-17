import type { Metadata } from "next";
import { cacheLife, cacheTag } from "next/cache";
import { notFound } from "next/navigation";
import {
  firstSearchParam,
  pageFromSearchParam,
} from "@/app/_shared/search-params";
import type { GuestDelivery } from "@/application/guest/guest-repository";
import { GUESTS_PAGE_SIZE } from "@/application/guest/guest-service";
import {
  BlockPlaceholder,
  DeferredRender,
} from "@/components/app/deferred-render";
import { InvitationHeader } from "@/components/customer/invitation-header";
import { messageDataFrom } from "@/components/customer/message-data";
import { formatNumber } from "@/components/ui/format";
import { Pagination, pageCountFor } from "@/components/ui/pagination";
import { getCustomerInPrivateCache, requireCustomer } from "@/composition/auth";
import { getInvitationHelpChatUrl } from "@/composition/catalog";
import { getGuestService } from "@/composition/guests";
import { PRIVATE_PAGES_TAG } from "@/composition/private-pages";
import { getProductionService } from "@/composition/production";
import { toSiteUrl } from "@/composition/site";
import { getWishService } from "@/composition/wishes";
import { customerGuestBookPath } from "@/config/routes";
import { packageScope } from "@/domain/catalog/package-scope";
import {
  buildGuestInvitationPath,
  opensWithoutGuestToken,
} from "@/domain/invitation/invitation-link";
import { DEFAULT_BASIC_SHARE_MESSAGE } from "@/domain/messaging/share-templates";
import {
  addGuestNamesAction,
  markCustomerSentAction,
  removeCustomerGuestsAction,
  saveCustomerShareMessageAction,
} from "../guest-actions";
import { redirectUnknownInvitation } from "../invitation-link";
import { headerPropsFrom, loadOverview } from "../overview";
import { DELIVERY_PARAM, deliveryFrom } from "./delivery-filter";
import { SenderGuide } from "./guide";
import { SenderWorkspace } from "./sender-workspace";
import { TeamGuestList } from "./team-guest-list";

export const metadata: Metadata = { title: "Daftar tamu" };

/** Blocking render: the loading shell carries the navigation; this page waits for its data. */
export const instant = false;

type Props = PageProps<"/akun/undangan/[slug]/tamu">;

/**
 * Cached per session ("use cache: private") so the tab can load before the click; at
 * most 30 seconds old, and cleared by any save. Null when the session is not a
 * customer's (the page then redirects).
 */
async function loadGuestBook(
  slug: string,
  page: number,
  search: string | undefined,
  delivery: GuestDelivery | undefined,
) {
  "use cache: private";
  cacheLife({ stale: 30 });
  cacheTag(PRIVATE_PAGES_TAG);
  const customer = await getCustomerInPrivateCache();
  if (!customer) return null;
  const [guests, production, wishes] = await Promise.all([
    getGuestService("prefetch"),
    getProductionService("prefetch"),
    getWishService("prefetch"),
  ]);
  const overview = await loadOverview(customer, slug, {
    production,
    guests,
    wishes,
  });
  const list = overview
    ? await guests.getGuestList(
        customer,
        overview.invitation.id,
        {
          page,
          ...(search ? { search } : {}),
          ...(delivery ? { delivery } : {}),
        },
        undefined,
        { withGroups: false, withSentCount: true },
      )
    : null;
  return { list, overview };
}

/** Why the send buttons are off: not live yet, or past its masa aktif. */
function blockedReasonFor(
  publishedAt: string | null,
  activeUntil: string | null,
  now: number,
): string | null {
  if (!publishedAt) {
    return "Undangan belum tayang. Kamu sudah bisa menulis nama tamu dan menyiapkan pesan; tombol kirim aktif setelah undangan tayang.";
  }
  if (activeUntil && Date.parse(activeUntil) <= now) {
    return "Masa aktif undangan sudah berakhir, link tidak bisa dibuka lagi.";
  }
  return null;
}

export default async function CustomerGuestBookPage({
  params,
  searchParams,
}: Props) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const page = pageFromSearchParam(firstSearchParam(query.halaman));
  const search = firstSearchParam(query.cari)?.trim() || undefined;
  const delivery = deliveryFrom(firstSearchParam(query.status));
  const loaded = await loadGuestBook(
    slug,
    page,
    search,
    delivery === "all" ? undefined : delivery,
  );
  if (!loaded) {
    await requireCustomer();
    notFound();
  }
  const { list, overview } = loaded;
  if (!list || !overview) {
    return redirectUnknownInvitation(slug, "/tamu");
  }
  const { invitation } = list;
  const record = overview.invitation;
  const { now } = overview;
  const total = list.totalCount ?? list.page.total;
  const sent = list.sentCount ?? 0;
  const basePath = customerGuestBookPath(record.slug);
  const pageGuests = list.page.guests;

  const footer = (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p>
        Menampilkan {formatNumber(pageGuests.length)} dari{" "}
        {formatNumber(list.page.total)} tamu
      </p>
      <Pagination
        page={page}
        pageCount={pageCountFor(list.page.total, GUESTS_PAGE_SIZE)}
        hrefForPage={(target) => {
          const params = new URLSearchParams();
          const status = DELIVERY_PARAM[delivery];
          if (status) params.set("status", status);
          if (search) params.set("cari", search);
          if (target > 1) params.set("halaman", String(target));
          const queryString = params.toString();
          return `${basePath}${queryString ? `?${queryString}` : ""}`;
        }}
      />
    </div>
  );

  const header = (
    <InvitationHeader
      {...headerPropsFrom(overview, toSiteUrl(`/u/${record.slug}`))}
      current="guests"
    />
  );

  // Medium and Pro: the team keeps the list; the customer follows the answers.
  if (!opensWithoutGuestToken(invitation.linkMode)) {
    return (
      <div className="space-y-5">
        {header}
        <TeamGuestList
          guests={pageGuests}
          helpUrl={getInvitationHelpChatUrl(invitation.slug)}
          footer={footer}
          fullMonitoring={
            packageScope(record.order.featureKeys).rsvpMonitoring === "full"
          }
        />
      </div>
    );
  }

  const linkFor = (guest: {
    readonly name: string;
    readonly accessToken: string;
  }) =>
    toSiteUrl(
      buildGuestInvitationPath(invitation.slug, invitation.linkMode, guest),
    );

  return (
    <div className="space-y-4">
      {header}
      <SenderGuide />
      {/* Cards and table follow the header and tabs by a frame (DeferredRender). */}
      <DeferredRender fallback={<BlockPlaceholder height="900px" />}>
        <SenderWorkspace
          invitationId={record.id}
          savedMessage={invitation.shareMessage ?? DEFAULT_BASIC_SHARE_MESSAGE}
          data={messageDataFrom(record)}
          guests={pageGuests.map((guest) => ({
            id: guest.id,
            name: guest.name,
            phoneNumber: guest.phoneNumber,
            sent: guest.invitationSentAt !== null,
            link: linkFor(guest),
          }))}
          sampleLink={linkFor({ name: "Nama Tamu", accessToken: "" })}
          blockedReason={blockedReasonFor(
            invitation.publishedAt,
            record.activeUntil,
            now,
          )}
          counts={{ all: total, unsent: Math.max(total - sent, 0), sent }}
          delivery={delivery}
          search={search}
          basePath={basePath}
          offset={(page - 1) * GUESTS_PAGE_SIZE}
          tableFooter={footer}
          addNames={addGuestNamesAction.bind(null, record.id)}
          saveMessage={saveCustomerShareMessageAction.bind(null, record.id)}
          markSent={markCustomerSentAction.bind(null, record.id)}
          removeGuests={removeCustomerGuestsAction.bind(null, record.id)}
        />
      </DeferredRender>
    </div>
  );
}
