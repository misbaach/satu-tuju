import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { notFound } from "next/navigation";
import { getProfileInPrivateCache, requireAdmin } from "@/composition/auth";
import { PRIVATE_PAGES_TAG } from "@/composition/private-pages";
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
  const data = await loadMessageDataCached(invitationId);
  if (data === "not_admin") {
    await requireAdmin();
    notFound();
  }
  if (data === "missing") {
    notFound();
  }
  return data;
}

/** Cached per session, so the tabs can prepare the page before the click. */
async function loadMessageDataCached(
  invitationId: string,
): Promise<MessageData | "not_admin" | "missing"> {
  "use cache: private";
  cacheLife({ stale: 30 });
  cacheTag(PRIVATE_PAGES_TAG);
  const actor = await getProfileInPrivateCache();
  if (!actor || !isAdmin(actor)) return "not_admin";
  const production = await getProductionService("prefetch");
  const invitation = await production.get(actor, invitationId);
  if (!invitation) return "missing";
  const { base, event } = messageBaseFrom(invitation.briefInput);
  return {
    actor,
    base,
    event,
    sender: `${base.nama_kedua_mempelai} · Undangan Digital Kita`,
  };
}
