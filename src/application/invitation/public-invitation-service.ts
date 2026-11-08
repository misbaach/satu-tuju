import {
  type GuestWish,
  rsvpInputSchema,
  sharedGuestNameSchema,
  wishInputSchema,
} from "@/domain/guest/guest-response";
import {
  isValidAccessToken,
  type LinkMode,
} from "@/domain/invitation/invitation-link";
import {
  type Block,
  isBlockEnabled,
  type LayoutIssue,
  parseLayout,
} from "@/domain/invitation/layout";
import type { Theme } from "@/domain/invitation/theme";
import type {
  InvitationGuestRecord,
  PublicInvitationRepository,
  WishSubmission,
} from "./public-invitation-repository";

export interface PublicInvitation {
  readonly id: string;
  readonly slug: string;
  readonly linkMode: LinkMode;
  readonly theme: Theme;
  readonly blocks: readonly Block[];
  readonly issues: readonly LayoutIssue[];
  readonly musicPath: string | null;
  /** The layout shows "Ucapan & Doa", so the page needs the wishes. */
  readonly showsWishes: boolean;
  /** "Masa aktif" is over: the page says so instead of showing the invitation. */
  readonly expired: boolean;
}

export type GuestResponseOutcome =
  | {
      readonly kind: "saved";
      /** The couple reviews wishes before they are shown. */
      readonly awaitingReview?: boolean;
    }
  | { readonly kind: "rejected"; readonly message: string };

const UNKNOWN_GUEST: GuestResponseOutcome = {
  kind: "rejected",
  message: "Link undangan ini tidak dikenali.",
};

/** The shared link is unknown, unpublished, or past its masa aktif. */
const CLOSED: GuestResponseOutcome = {
  kind: "rejected",
  message: "Undangan ini sudah tidak menerima jawaban.",
};

function wishOutcome(
  result: WishSubmission,
  unknown: GuestResponseOutcome,
): GuestResponseOutcome {
  switch (result) {
    case "saved":
      return { kind: "saved" };
    case "pending":
      return { kind: "saved", awaitingReview: true };
    case "limit_reached":
      return {
        kind: "rejected",
        message: "Kamu sudah mengirim cukup banyak ucapan. Terima kasih!",
      };
    case "unknown_guest":
      return unknown;
  }
}

function firstIssue(error: { issues: readonly { message: string }[] }) {
  return error.issues[0]?.message ?? "Isian tidak valid.";
}

export class PublicInvitationService {
  constructor(private readonly invitations: PublicInvitationRepository) {}

  async getPublishedInvitation(
    slug: string,
    now: Date = new Date(),
  ): Promise<PublicInvitation | null> {
    const record = await this.invitations.findPublishedBySlug(slug);
    if (!record) {
      return null;
    }
    const layout = parseLayout(record.publishedLayout);
    const features = { countdown: record.countdownEnabled };
    const blocks = layout.blocks.filter((block) =>
      isBlockEnabled(block, features),
    );
    return {
      id: record.id,
      slug: record.slug,
      linkMode: record.linkMode,
      theme: layout.theme,
      blocks,
      issues: layout.issues,
      musicPath: record.musicPath,
      showsWishes: blocks.some((block) => block.type === "wishes"),
      expired:
        record.activeUntil !== null &&
        Date.parse(record.activeUntil) <= now.getTime(),
    };
  }

  /** Returns null for malformed tokens without touching the database. */
  async getGuest(
    slug: string,
    accessToken: string,
  ): Promise<InvitationGuestRecord | null> {
    if (!isValidAccessToken(accessToken)) {
      return null;
    }
    return this.invitations.findGuest(slug, accessToken);
  }

  recordGuestOpen(accessToken: string): Promise<void> {
    return this.invitations.recordGuestOpen(accessToken);
  }

  listWishes(invitationId: string): Promise<readonly GuestWish[]> {
    return this.invitations.listWishes(invitationId);
  }

  async submitRsvp(
    accessToken: string,
    input: unknown,
  ): Promise<GuestResponseOutcome> {
    if (!isValidAccessToken(accessToken)) {
      return UNKNOWN_GUEST;
    }
    const parsed = rsvpInputSchema.safeParse(input);
    if (!parsed.success) {
      return { kind: "rejected", message: firstIssue(parsed.error) };
    }
    const saved = await this.invitations.submitRsvp(accessToken, parsed.data);
    return saved ? { kind: "saved" } : UNKNOWN_GUEST;
  }

  async submitWish(
    accessToken: string,
    input: unknown,
  ): Promise<GuestResponseOutcome> {
    if (!isValidAccessToken(accessToken)) {
      return UNKNOWN_GUEST;
    }
    const parsed = wishInputSchema.safeParse(input);
    if (!parsed.success) {
      return { kind: "rejected", message: firstIssue(parsed.error) };
    }
    const result = await this.invitations.submitWish(
      accessToken,
      parsed.data.message,
    );
    return wishOutcome(result, UNKNOWN_GUEST);
  }

  /** Shared link (Basic): RSVP under the name the guest typed. */
  async submitSharedRsvp(
    slug: string,
    input: { readonly name: unknown } & Record<string, unknown>,
  ): Promise<GuestResponseOutcome> {
    const name = sharedGuestNameSchema.safeParse(input.name);
    if (!name.success) {
      return { kind: "rejected", message: firstIssue(name.error) };
    }
    const parsed = rsvpInputSchema.safeParse(input);
    if (!parsed.success) {
      return { kind: "rejected", message: firstIssue(parsed.error) };
    }
    const result = await this.invitations.submitSharedRsvp(
      slug,
      name.data,
      parsed.data,
    );
    switch (result) {
      case "saved":
        return { kind: "saved" };
      case "limit_reached":
        return {
          kind: "rejected",
          message: "Undangan ini sudah tidak menerima tamu baru.",
        };
      case "not_found":
        return CLOSED;
    }
  }

  /** Shared link (Basic): a wish under the name the guest typed. */
  async submitSharedWish(
    slug: string,
    input: { readonly name: unknown; readonly message: unknown },
  ): Promise<GuestResponseOutcome> {
    const name = sharedGuestNameSchema.safeParse(input.name);
    if (!name.success) {
      return { kind: "rejected", message: firstIssue(name.error) };
    }
    const parsed = wishInputSchema.safeParse(input);
    if (!parsed.success) {
      return { kind: "rejected", message: firstIssue(parsed.error) };
    }
    const result = await this.invitations.submitSharedWish(
      slug,
      name.data,
      parsed.data.message,
    );
    return wishOutcome(result, CLOSED);
  }
}
