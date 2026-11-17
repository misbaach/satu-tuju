import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { notFound } from "next/navigation";
import type {
  GuestView,
  ManagedInvitation,
} from "@/application/guest/guest-repository";
import type {
  GuestList,
  GuestListFilter,
} from "@/application/guest/guest-service";
import type {
  EventRsvp,
  GuestStats,
} from "@/application/invitation/invitation-production-service";
import type { MessageTemplate } from "@/application/messaging/messaging-repository";
import { getProfileInPrivateCache, requireAdmin } from "@/composition/auth";
import { getInvitationHelpChatUrl } from "@/composition/catalog";
import { getGuestService } from "@/composition/guests";
import { getMessagingService } from "@/composition/messaging";
import { PRIVATE_PAGES_TAG } from "@/composition/private-pages";
import { getProductionService } from "@/composition/production";
import { toSiteUrl } from "@/composition/site";
import { isAdmin, type Profile } from "@/domain/account/profile";
import {
  type PackageScope,
  packageScope,
} from "@/domain/catalog/package-scope";
import { formatBriefDate } from "@/domain/invitation/apply-brief";
import type { InvitationBriefInput } from "@/domain/invitation/brief-limits";
import {
  buildGuestInvitationPath,
  INVITATION_PATH_PREFIX,
} from "@/domain/invitation/invitation-link";
import { BUILTIN_TEMPLATES } from "@/domain/messaging/message-template";
import { messageBaseFrom } from "@/domain/messaging/message-values";
import type { EventOption, GroupOption, SendingData } from "./form-state";

export interface GuestBookData {
  readonly actor: Profile;
  readonly list: GuestList;
  readonly filter: GuestListFilter;
  readonly events: readonly EventOption[];
  readonly groupOptions: readonly GroupOption[];
  /** The saved message, message base and per-guest links for copying. */
  readonly sending: SendingData;
  readonly stats: GuestStats;
  readonly eventStats: readonly EventRsvp[];
  /** "Paket Pengantin": the package the couple bought and its WhatsApp quota. */
  readonly order: {
    readonly packageName: string;
    readonly blastQuota: number;
  };
  /** "Upgrade paket": chats with the admin about this invitation. */
  readonly helpUrl: string | null;
  /** What the package includes (price list): sending, reminders, WA quota. */
  readonly scope: PackageScope;
}

/**
 * Everything the team's guest pages show: the guests (one page), the groups, and the
 * customer's events for "Sesi Acara" and RSVP. Customers are sent to their invitation.
 */
export async function loadGuestBook(
  invitationId: string,
  filter: GuestListFilter,
  options: { readonly groupId?: string } = {},
): Promise<GuestBookData> {
  const data = await loadGuestBookCached(
    invitationId,
    filter,
    options.groupId ?? null,
  );
  if (data === "not_admin") {
    // Signed out or a customer: requireAdmin() redirects; anything else is not found.
    await requireAdmin();
    notFound();
  }
  if (data === "missing") {
    notFound();
  }
  return data;
}

/** The customer's public events, for "Sesi Acara" and the RSVP choices. */
function eventOptionsFrom(
  events: InvitationBriefInput["events"],
): EventOption[] {
  return events
    .filter((event) => event.title.trim() && !event.private)
    .map((event) => ({
      title: event.title.trim(),
      when: [
        event.date ? formatBriefDate(event.date) : "",
        [event.startTime, event.endTime].filter(Boolean).join("–"),
      ]
        .filter(Boolean)
        .join(" · "),
    }));
}

/** Templates, the message values, and each guest's link, for copying a message. */
function sendingDataFor({
  templates,
  brief,
  guests,
  invitation,
}: {
  readonly templates: readonly MessageTemplate[];
  readonly brief: InvitationBriefInput;
  readonly guests: readonly GuestView[];
  readonly invitation: Pick<ManagedInvitation, "slug" | "linkMode">;
}): SendingData {
  return {
    templates: [
      ...templates.map(({ id: key, title, body, kind }) => ({
        key,
        title,
        body,
        kind,
      })),
      ...BUILTIN_TEMPLATES.map(({ key, title, body, kind }) => ({
        key,
        title,
        body,
        kind,
      })),
    ],
    base: messageBaseFrom(brief).base,
    links: Object.fromEntries(
      guests.map((guest) => [
        guest.id,
        toSiteUrl(
          buildGuestInvitationPath(invitation.slug, invitation.linkMode, guest),
        ),
      ]),
    ),
  };
}

/**
 * Cached per session ("use cache: private") so a tab or step link can prepare the page
 * before the click; at most 30 seconds old, and cleared by any save.
 */
async function loadGuestBookCached(
  invitationId: string,
  filter: GuestListFilter,
  groupId: string | null,
): Promise<GuestBookData | "not_admin" | "missing"> {
  "use cache: private";
  cacheLife({ stale: 30 });
  cacheTag(PRIVATE_PAGES_TAG);
  const actor = await getProfileInPrivateCache();
  // Guests and sending are handled by the team.
  if (!actor || !isAdmin(actor)) return "not_admin";
  const [guests, production, messaging] = await Promise.all([
    getGuestService("prefetch"),
    getProductionService("prefetch"),
    getMessagingService("prefetch"),
  ]);
  const [list, found, templates] = await Promise.all([
    guests.getGuestList(actor, invitationId, filter, groupId ?? undefined, {
      withStatusCounts: true,
    }),
    production.getWithRsvpSummary(actor, invitationId),
    messaging.listTemplates(actor, invitationId),
  ]);
  if (!list || !found) return "missing";
  const { invitation } = found;
  const managed = list.invitation;
  const sending = sendingDataFor({
    templates: templates ?? [],
    brief: invitation.briefInput,
    guests: list.page.guests,
    invitation: managed,
  });
  return {
    actor,
    list,
    filter,
    events: eventOptionsFrom(invitation.briefInput.events),
    sending,
    stats: found.stats,
    eventStats: found.events,
    order: {
      packageName: invitation.order.packageName,
      blastQuota: invitation.order.blastQuota,
    },
    scope: packageScope(invitation.order.featureKeys),
    helpUrl: getInvitationHelpChatUrl(
      toSiteUrl(`${INVITATION_PATH_PREFIX}/${managed.slug}`),
    ),
    groupOptions: list.groups.map((group) => ({
      name: group.name,
      eventTitles: group.eventTitles,
    })),
  };
}
