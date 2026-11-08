import { isAdmin, type Profile } from "@/domain/account/profile";

/** Owners see their own invitation; admins see every invitation. */
export function canManageInvitation(
  actor: Profile,
  invitationOwnerId: string,
): boolean {
  return isAdmin(actor) || invitationOwnerId === actor.id;
}

/**
 * The team builds invitations and manages guest lists; customers only send their data,
 * review the result and choose their link.
 */
export function canEditInvitationContent(actor: Profile): boolean {
  return isAdmin(actor);
}
