import { z } from "zod";
import { hasInvitationLink, MAX_SHARE_MESSAGE_LENGTH } from "./share-message";

// Kept apart from share-message.ts so the share page's client code does not bundle Zod.
export const shareMessageSchema = z
  .string()
  // Browsers submit textarea line breaks as CRLF; store what the customer sees.
  .transform((message) => message.replace(/\r\n?/g, "\n").trim())
  .pipe(
    z
      .string()
      .min(1, "Pesan tidak boleh kosong.")
      .max(
        MAX_SHARE_MESSAGE_LENGTH,
        `Maksimal ${MAX_SHARE_MESSAGE_LENGTH} karakter.`,
      )
      .refine(
        hasInvitationLink,
        "Pesan harus memuat {{link_undangan}} supaya tamu menerima link undangan.",
      ),
  );
