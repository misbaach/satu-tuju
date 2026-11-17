import type { GuestView } from "@/application/guest/guest-repository";
import { sharePath } from "@/config/routes";

/** "Kirim WhatsApp" for the ticked guests: the share page limited to them. */
export function shareHrefFor(
  invitationId: string,
  chosen: readonly GuestView[],
): string {
  return `${sharePath(invitationId)}?tamu=${encodeURIComponent(
    chosen.map((guest) => guest.id).join(","),
  )}`;
}

/** "Kirim Email": one mail to the ticked guests (in BCC); null when none has an email. */
export function emailHrefFor(
  chosen: readonly GuestView[],
  coupleNames: string,
): string | null {
  const recipients = chosen
    .map((guest) => guest.email)
    .filter((email): email is string => Boolean(email));
  if (recipients.length === 0) return null;
  const subject = `Undangan Pernikahan ${coupleNames}`.trim();
  const body =
    "Halo,\n\nBerikut kami kirimkan undangan pernikahan kami. Terima kasih.";
  return `mailto:?bcc=${encodeURIComponent(recipients.join(","))}&subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

/**
 * "Edit Informasi Tamu" starts from the ticked guests' group when they share one,
 * otherwise from `fallback` (the group whose page this is, or none).
 */
export function commonGroupOf(
  chosen: readonly GuestView[],
  fallback: string,
): string {
  return chosen.length > 0 &&
    chosen.every((guest) => guest.groupName === chosen[0]?.groupName)
    ? (chosen[0]?.groupName ?? fallback)
    : fallback;
}
