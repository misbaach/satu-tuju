import { z } from "zod";
import type { Profile } from "@/domain/account/profile";
import { canManageInvitation } from "@/domain/invitation/invitation-access";
import type { ManagedInvitationRepository } from "./guest-repository";
import {
  WISH_ACTIONS,
  type WishAction,
  type WishEntry,
  type WishRepository,
} from "./wish-repository";

/** Enough for any wedding; the list is read in one go. */
export const MAX_WISHES_LISTED = 1000;

export interface WishBook {
  readonly moderated: boolean;
  readonly wishes: readonly WishEntry[];
}

export type ModerateWishesOutcome =
  | {
      readonly kind: "done";
      readonly action: WishAction;
      readonly count: number;
    }
  | { readonly kind: "not_found" }
  | { readonly kind: "invalid"; readonly message: string };

const moderationSchema = z.object({
  action: z.enum(WISH_ACTIONS),
  ids: z
    .array(z.uuid())
    .min(1, "Pilih ucapan terlebih dahulu.")
    .max(MAX_WISHES_LISTED),
});

/** "Ucapan Pernikahan": the couple reads, shows (after review) and deletes wishes. */
export class WishService {
  constructor(
    private readonly invitations: ManagedInvitationRepository,
    private readonly wishes: WishRepository,
  ) {}

  private async canManage(actor: Profile, invitationId: string) {
    const invitation = await this.invitations.findById(invitationId);
    return invitation && canManageInvitation(actor, invitation.ownerId)
      ? invitation
      : null;
  }

  async getWishBook(
    actor: Profile,
    invitationId: string,
  ): Promise<WishBook | null> {
    const invitation = await this.canManage(actor, invitationId);
    if (!invitation) {
      return null;
    }
    const [moderated, wishes] = await Promise.all([
      this.wishes.isModerated(invitationId),
      this.wishes.list(invitationId),
    ]);
    return {
      moderated,
      wishes,
    };
  }

  /** "Setiap ucapan ditinjau sebelum ditampilkan"; applies to wishes sent from now on. */
  async setModerated(
    actor: Profile,
    invitationId: string,
    moderated: boolean,
  ): Promise<boolean> {
    if (!(await this.canManage(actor, invitationId))) {
      return false;
    }
    await this.wishes.setModerated(invitationId, moderated);
    return true;
  }

  async moderate(
    actor: Profile,
    invitationId: string,
    input: unknown,
  ): Promise<ModerateWishesOutcome> {
    const parsed = moderationSchema.safeParse(input);
    if (!parsed.success) {
      return {
        kind: "invalid",
        message: parsed.error.issues[0]?.message ?? "Pilihan tidak valid.",
      };
    }
    if (!(await this.canManage(actor, invitationId))) {
      return { kind: "not_found" };
    }
    const { action, ids } = parsed.data;
    const count = await this.wishes.apply(invitationId, action, [
      ...new Set(ids),
    ]);
    return { kind: "done", action, count };
  }
}
