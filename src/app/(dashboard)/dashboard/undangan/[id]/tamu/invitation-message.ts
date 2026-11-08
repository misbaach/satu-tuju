import type { GuestView } from "@/application/guest/guest-repository";
import { renderMessage } from "@/domain/messaging/message-template";
import type { SendingData } from "./form-state";

/** The invitation message one guest receives. */
export function invitationMessage(
  body: string,
  guest: Pick<GuestView, "id" | "name">,
  sending: SendingData,
  title = "Undangan Pernikahan",
): string {
  return renderMessage(body, {
    ...sending.base,
    judul: title,
    nama: guest.name,
    link_undangan: sending.links[guest.id] ?? "",
  });
}
