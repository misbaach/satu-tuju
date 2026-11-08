import "server-only";
import { notFound } from "next/navigation";
import { requireProfile } from "@/composition/auth";
import { getProductionService } from "@/composition/production";
import { isAdmin, type Profile } from "@/domain/account/profile";
import type { MessageEvent } from "@/domain/messaging/message-template";
import {
  type MessageBase,
  messageBaseFrom,
} from "@/domain/messaging/message-values";

export interface MessageData {
  readonly actor: Profile;
  readonly base: MessageBase;
  /** The main event: what reminders and thank-you messages count from. */
  readonly event: MessageEvent | undefined;
  /** Shown as the sender in the WhatsApp preview. */
  readonly sender: string;
}

/** The team's message pages: the customer's names and main event fill the variables. */
export async function loadMessageData(
  invitationId: string,
): Promise<MessageData> {
  const actor = await requireProfile();
  if (!isAdmin(actor)) {
    notFound();
  }
  const production = await getProductionService("render");
  const invitation = await production.get(actor, invitationId);
  if (!invitation) {
    notFound();
  }
  const { base, event } = messageBaseFrom(invitation.briefInput);
  return {
    actor,
    base,
    event,
    sender: `${base.nama_kedua_mempelai} · Undangan Digital Kita`,
  };
}
