import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { InvitationEnded } from "@/components/invitation/invitation-ended";
import { InvitationView } from "@/components/invitation/invitation-view";
import { PUBLIC_ASSET_BASE_URL } from "@/composition/assets";
import { invitationMetadata } from "@/composition/invitation-metadata";
import {
  getGuest,
  getPublishedInvitation,
  listWishes,
  recordGuestOpenAfterResponse,
} from "@/composition/public-invitation";
import { blocksForGuest } from "@/domain/invitation/guest-events";
import { opensWithoutGuestToken } from "@/domain/invitation/invitation-link";
import { submitRsvpAction, submitWishAction } from "./actions";

export async function generateMetadata({
  params,
}: PageProps<"/u/[slug]/[token]">): Promise<Metadata> {
  const { slug, token } = await params;
  const [invitation, guest] = await Promise.all([
    getPublishedInvitation(slug),
    getGuest(slug, token),
  ]);
  // Same rule as the page: a wrong token (or a shared-link invitation) shows nothing,
  // not even the couple's names in the title or a link preview.
  return invitation && !opensWithoutGuestToken(invitation.linkMode) && guest
    ? invitationMetadata(invitation)
    : { title: "Undangan tidak ditemukan" };
}

/** Blocking render (see src/app/u/[slug]/page.tsx): the data is fast, a streamed fallback is not. */
export const instant = false;

/** Personal link (Medium/Pro): only opens with this guest's token. */
export default function GuestInvitationPage({
  params,
}: PageProps<"/u/[slug]/[token]">) {
  return <GuestInvitation params={params} />;
}

async function GuestInvitation({
  params,
}: Pick<PageProps<"/u/[slug]/[token]">, "params">) {
  const { slug, token } = await params;
  const [invitation, guest] = await Promise.all([
    getPublishedInvitation(slug),
    getGuest(slug, token),
  ]);
  if (!invitation || opensWithoutGuestToken(invitation.linkMode) || !guest) {
    notFound();
  }
  if (invitation.expired) {
    return <InvitationEnded />;
  }
  const wishes = invitation.showsWishes
    ? await listWishes(invitation.id)
    : undefined;
  recordGuestOpenAfterResponse(token);
  return (
    <InvitationView
      theme={invitation.theme}
      blocks={blocksForGuest(invitation.blocks, guest.eventTitles)}
      musicUrl={
        invitation.musicPath
          ? `${PUBLIC_ASSET_BASE_URL}${invitation.musicPath}`
          : null
      }
      context={{
        assetBaseUrl: PUBLIC_ASSET_BASE_URL,
        guestName: guest.name,
        guest: {
          accessToken: token,
          rsvp: guest.rsvp,
          submitRsvp: submitRsvpAction,
          submitWish: submitWishAction.bind(null, invitation.id),
        },
        ...(wishes ? { wishes } : {}),
      }}
    />
  );
}
