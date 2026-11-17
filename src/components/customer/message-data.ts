import type { InvitationBriefInput } from "@/domain/invitation/brief-limits";
import { messageBaseFrom } from "@/domain/messaging/message-values";

/** The invitation data a message can use; null where the team has not filled it in yet. */
export interface MessageData {
  readonly mempelai: string | null;
  readonly tanggal: string | null;
  readonly jam: string | null;
  readonly lokasi: string | null;
}

export function messageDataFrom(
  invitation: {
    readonly brief: {
      readonly groom: { readonly nickname: string };
      readonly bride: { readonly nickname: string };
    } | null;
    readonly briefInput: InvitationBriefInput;
  } | null,
): MessageData {
  if (!invitation?.brief) {
    return { mempelai: null, tanggal: null, jam: null, lokasi: null };
  }
  const { base } = messageBaseFrom(invitation.briefInput);
  const couple = [
    invitation.brief.groom.nickname,
    invitation.brief.bride.nickname,
  ]
    .map((name) => name.trim())
    .filter(Boolean)
    .join(" & ");
  return {
    mempelai: couple || null,
    tanggal: base.tanggal || null,
    jam: base.jam || null,
    lokasi: base.lokasi || null,
  };
}
