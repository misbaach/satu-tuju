import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { after } from "next/server";
import { cache } from "react";
import type { InvitationGuestRecord } from "@/application/invitation/public-invitation-repository";
import {
  type GuestResponseOutcome,
  type PublicInvitation,
  PublicInvitationService,
} from "@/application/invitation/public-invitation-service";
import type { GuestWish } from "@/domain/guest/guest-response";
import { logError } from "@/infrastructure/logger";
import { createSupabasePublicClient } from "@/infrastructure/supabase/public-client";
import { SupabasePublicInvitationRepository } from "@/infrastructure/supabase/supabase-public-invitation-repository";

/** Cache tags; publishing an invitation must revalidate both. */
export const invitationCacheTags = {
  bySlug: (slug: string) => `invitation-slug:${slug}`,
  byId: (id: string) => `invitation:${id}`,
  /** Separate from the page so a new wish does not re-render the whole invitation cache. */
  wishes: (id: string) => `invitation-wishes:${id}`,
};

function createService(): PublicInvitationService {
  return new PublicInvitationService(
    new SupabasePublicInvitationRepository(createSupabasePublicClient()),
  );
}

/** Cached and shared by every visitor; contains no guest data. */
export async function getPublishedInvitation(
  slug: string,
): Promise<PublicInvitation | null> {
  "use cache";
  cacheLife("hours");
  cacheTag(invitationCacheTags.bySlug(slug));

  const invitation = await createService().getPublishedInvitation(slug);
  if (invitation) {
    cacheTag(invitationCacheTags.byId(invitation.id));
    if (invitation.issues.length > 0) {
      logError("invitation.layout_issues", {
        invitationId: invitation.id,
        issues: invitation.issues,
      });
    }
  }
  return invitation;
}

/**
 * Never in a shared cache: the token is a secret and must not end up in a cache key.
 * `cache()` only remembers it for the current request, so the page and its metadata
 * check the guest with one query.
 */
export const getGuest = cache(
  (slug: string, accessToken: string): Promise<InvitationGuestRecord | null> =>
    createService().getGuest(slug, accessToken),
);

/** "Ucapan & Doa" shown on the page; expired whenever a guest sends one. */
export async function listWishes(
  invitationId: string,
): Promise<readonly GuestWish[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(invitationCacheTags.wishes(invitationId));
  return createService().listWishes(invitationId);
}

export function submitRsvp(
  accessToken: string,
  input: unknown,
): Promise<GuestResponseOutcome> {
  return createService().submitRsvp(accessToken, input);
}

export function submitWish(
  accessToken: string,
  input: unknown,
): Promise<GuestResponseOutcome> {
  return createService().submitWish(accessToken, input);
}

/** Shared link (Basic): RSVP under the name the guest typed. */
export function submitSharedRsvp(
  slug: string,
  input: { readonly name: unknown } & Record<string, unknown>,
): Promise<GuestResponseOutcome> {
  return createService().submitSharedRsvp(slug, input);
}

/** Shared link (Basic): a wish under the name the guest typed. */
export function submitSharedWish(
  slug: string,
  input: { readonly name: unknown; readonly message: unknown },
): Promise<GuestResponseOutcome> {
  return createService().submitSharedWish(slug, input);
}

/** Runs after the response is sent, so it never slows down the page. */
export function recordGuestOpenAfterResponse(accessToken: string): void {
  after(async () => {
    try {
      await createService().recordGuestOpen(accessToken);
    } catch (error) {
      logError("invitation.record_open_failed", {
        message: error instanceof Error ? error.message : String(error),
      });
    }
  });
}
