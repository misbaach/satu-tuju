import { DomainError } from "@/domain/shared/domain-error";

// E.164 digits without '+', same rule as the phone_number columns in the database.
const PHONE_PATTERN = /^[1-9][0-9]{7,14}$/;

export class InvalidPhoneNumberError extends DomainError {
  constructor(phoneNumber: string) {
    super(
      "INVALID_PHONE_NUMBER",
      `Nomor WhatsApp tidak valid: "${phoneNumber}". Gunakan format 62xxxxxxxxxx.`,
    );
  }
}

export function isValidPhoneNumber(phoneNumber: string): boolean {
  return PHONE_PATTERN.test(phoneNumber);
}

/** Click-to-chat link that opens WhatsApp with the message pre-filled. */
export function buildWhatsAppChatUrl(
  phoneNumber: string,
  message: string,
): string {
  if (!isValidPhoneNumber(phoneNumber)) {
    throw new InvalidPhoneNumberError(phoneNumber);
  }
  // encodeURIComponent (spaces as %20), which is the encoding WhatsApp documents.
  return `https://wa.me/${phoneNumber}?text=${encodeURIComponent(message)}`;
}

/** For guests without a number: WhatsApp opens with the message and lets you pick the chat. */
export function buildWhatsAppShareUrl(message: string): string {
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}

/** Opens the guest's chat, or lets the sender pick one when there is no number. */
export function whatsAppUrlFor(
  phoneNumber: string | null,
  message: string,
): string {
  return phoneNumber
    ? buildWhatsAppChatUrl(phoneNumber, message)
    : buildWhatsAppShareUrl(message);
}
