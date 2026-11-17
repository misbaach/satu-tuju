import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { InvitationEnded } from "@/components/invitation/invitation-ended";
import { InvitationView } from "@/components/invitation/invitation-view";
import { PUBLIC_ASSET_BASE_URL } from "@/composition/assets";
import { invitationMetadata } from "@/composition/invitation-metadata";
import {
  getPublishedInvitation,
  listWishes,
} from "@/composition/public-invitation";
import { opensWithoutGuestToken } from "@/domain/invitation/invitation-link";
import { isValidSlug } from "@/domain/invitation/slug";
import { submitSharedRsvpAction, submitSharedWishAction } from "./actions";

export async function generateMetadata({
  params,
}: PageProps<"/u/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  if (!isValidSlug(slug)) {
    return { title: "Undangan tidak ditemukan" };
  }
  const invitation = await getPublishedInvitation(slug);
  // Same rule as the page: personal-link invitations do not open here, so their title
  // (the couple's names) is not shown either.
  return invitation && opensWithoutGuestToken(invitation.linkMode)
    ? invitationMetadata(invitation)
    : { title: "Undangan tidak ditemukan" };
}

/**
 * Rendered in one piece instead of streaming behind a fallback: the data is cached, and
 * React holds a streamed fallback on screen for at least 300 ms. Awaiting params here also
 * lets Next.js keep a fully static copy per invitation URL, and send a real 404.
 */
export const instant = false;

/**
 * Invitations are created at runtime, so no real slug is known at build time. Cache
 * Components requires at least one param; this one can never be a valid slug. Every real
 * invitation is then rendered on its first visit and kept as a static page (ISR), which a CDN
 * may serve: one shared Basic link is opened by hundreds of guests.
 */
const BUILD_PLACEHOLDER_SLUG = "__placeholder__";

export function generateStaticParams() {
  return [{ slug: BUILD_PLACEHOLDER_SLUG }];
}

/**
 * Shared link for Basic invitations, optionally with the guest name: /u/<slug>?to=<nama>.
 * Per-guest invitations 404 here by design.
 */
export default async function PublicInvitationPage({
  params,
}: PageProps<"/u/[slug]">) {
  const { slug } = await params;
  if (!isValidSlug(slug)) {
    notFound();
  }
  const invitation = await getPublishedInvitation(slug);
  if (!invitation || !opensWithoutGuestToken(invitation.linkMode)) {
    notFound();
  }
  if (invitation.expired) {
    return <InvitationEnded />;
  }
  const wishes = invitation.showsWishes
    ? await listWishes(invitation.id)
    : undefined;
  return (
    <InvitationView
      theme={invitation.theme}
      blocks={invitation.blocks}
      musicUrl={
        invitation.musicPath
          ? `${PUBLIC_ASSET_BASE_URL}${invitation.musicPath}`
          : null
      }
      context={{
        assetBaseUrl: PUBLIC_ASSET_BASE_URL,
        // "?to=<nama>" is read in the browser, so this page stays static.
        guestNameFromLink: true,
        // Guests answer under the name they type (prefilled from "?to=").
        guest: {
          rsvp: null,
          submitRsvp: submitSharedRsvpAction.bind(null, invitation.slug),
          submitWish: submitSharedWishAction.bind(
            null,
            invitation.slug,
            invitation.id,
          ),
        },
        ...(wishes ? { wishes } : {}),
      }}
    />
  );
}
