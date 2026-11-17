import type { WishEntry } from "@/application/guest/wish-repository";
import type {
  GuestStats,
  ProductionView,
} from "@/application/invitation/invitation-production-service";
import { formatShortDate } from "@/components/ui/format";
import type { getGuestService } from "@/composition/guests";
import type { getProductionService } from "@/composition/production";
import type { getWishService } from "@/composition/wishes";
import type { Profile } from "@/domain/account/profile";
import { formatBriefDate } from "@/domain/invitation/apply-brief";
import {
  eventTimeText,
  mainEventOf,
} from "@/domain/messaging/message-template";

type Services = {
  readonly production: Awaited<ReturnType<typeof getProductionService>>;
  readonly guests: Awaited<ReturnType<typeof getGuestService>>;
  /** Left out where wishes are not shown ("Undangan saya"): no wishes are read. */
  readonly wishes?: Awaited<ReturnType<typeof getWishService>>;
};

/** Everything the invitation pages show at the top: counts, and the main event. */
export interface InvitationOverview {
  readonly invitation: ProductionView;
  readonly stats: GuestStats;
  readonly sentCount: number;
  readonly wishCount: number;
  /** Newest first ("RSVP & ucapan"). */
  readonly wishes: readonly WishEntry[];
  /** Read inside the cache, so a prefetch can prepare the page (see the summary page). */
  readonly now: number;
}

/** The invitation by its link name, with its numbers; null when it is not theirs. */
export async function loadOverview(
  customer: Profile,
  slug: string,
  services: Services,
): Promise<InvitationOverview | null> {
  const found = await services.production.getWithGuestCountBySlug(
    customer,
    slug,
  );
  if (!found) return null;
  const id = found.invitation.id;
  const [sentCount, wishBook] = await Promise.all([
    services.guests.countSent(customer, id),
    services.wishes?.getWishBook(customer, id) ?? null,
  ]);
  return {
    invitation: found.invitation,
    stats: found.stats,
    sentCount: sentCount ?? 0,
    wishCount: wishBook?.wishes.length ?? 0,
    wishes: wishBook?.wishes ?? [],
    now: Date.now(),
  };
}

export interface EventFacts {
  /** "Minggu, 13 Desember 2026". */
  readonly dateText: string;
  /** "Min, 13 Des 2026". */
  readonly shortDate: string;
  /** "13 · 12 · 2026", for the monogram tile. */
  readonly dotDate: string;
  readonly timeText: string;
  readonly venue: string;
  /** Days until the main event; negative once it has passed. */
  readonly daysLeft: number;
}

const SHORT_DATE = new Intl.DateTimeFormat("id-ID", {
  weekday: "long",
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

/** The main event as the pages show it; null until the team has filled in the data. */
export function eventFacts(
  invitation: ProductionView,
  now: number,
): EventFacts | null {
  const event = invitation.brief ? mainEventOf(invitation.brief.events) : null;
  if (!event?.date) return null;
  const day = Date.parse(`${event.date}T00:00:00+07:00`);
  const [year, month, date] = event.date.split("-");
  return {
    dateText: formatBriefDate(event.date),
    shortDate: SHORT_DATE.format(new Date(`${event.date}T00:00:00Z`)),
    dotDate: `${date} · ${month} · ${year}`,
    timeText: eventTimeText(event),
    venue: event.venue,
    daysLeft: Math.ceil((day - now) / 86_400_000),
  };
}

/** "Wili & Dinda", or the customer-facing name before the data is in. */
export function coupleTitle(invitation: ProductionView): string {
  return invitation.brief
    ? `${invitation.brief.groom.nickname} & ${invitation.brief.bride.nickname}`
    : "Undangan baru";
}

/** "W&D" for the monogram tile. */
export function coupleMonogram(invitation: ProductionView): string {
  if (!invitation.brief) return "";
  const first = (name: string) => name.trim().charAt(0).toUpperCase();
  return `${first(invitation.brief.groom.nickname)}&${first(invitation.brief.bride.nickname)}`;
}

/** What InvitationHeader needs, from the overview. */
export function headerPropsFrom(
  overview: InvitationOverview,
  publicUrl: string,
) {
  const { invitation, stats, wishCount, now } = overview;
  const event = eventFacts(invitation, now);
  const live = invitation.publishedAt !== null;
  return {
    slug: invitation.slug,
    title: coupleTitle(invitation),
    status: invitation.status,
    live,
    packageName: invitation.order.packageName,
    activeUntilText: invitation.activeUntil
      ? formatShortDate(invitation.activeUntil)
      : null,
    event: event
      ? {
          shortDate: event.shortDate,
          venue: event.venue,
          daysLeft: event.daysLeft,
        }
      : null,
    guestCount: stats.total,
    responseCount: stats.attending + stats.notAttending + wishCount,
    publicUrl: live ? publicUrl : null,
    canSend: invitation.linkMode === "public",
  };
}
