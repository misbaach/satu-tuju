import { z } from "zod";
import { isValidPhoneNumber } from "@/domain/messaging/whatsapp-link";

const bankAccountSchema = z.object({
  bank: z.string().min(1),
  number: z.string().min(4),
  holder: z.string().min(1),
});

// NEXT_PUBLIC_* must be referenced literally so Next.js can inline them.
const parsed = z
  .object({
    siteUrl: z.url(),
    supabaseUrl: z.url(),
    supabasePublishableKey: z.string().min(1),
    // Enable after configuring the Google provider in Supabase (see supabase/config.toml).
    isGoogleSignInEnabled: z.stringbool().default(false),
    // Admin WhatsApp for "Pesan via admin" buttons; buttons are hidden when unset.
    adminWhatsAppNumber: z
      .string()
      .refine(isValidPhoneNumber, "Gunakan format 62xxxxxxxxxx.")
      .optional(),
    // Transfer destinations shown at checkout, as JSON: [{"bank","number","holder"}].
    paymentAccounts: z
      .string()
      .optional()
      .transform((raw, ctx) => {
        if (!raw) return [];
        try {
          return JSON.parse(raw) as unknown;
        } catch {
          ctx.addIssue({ code: "custom", message: "Harus berupa JSON." });
          return z.NEVER;
        }
      })
      .pipe(z.array(bankAccountSchema)),
  })
  .safeParse({
    siteUrl: process.env.NEXT_PUBLIC_SITE_URL,
    supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL,
    supabasePublishableKey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    isGoogleSignInEnabled: process.env.AUTH_GOOGLE_ENABLED,
    adminWhatsAppNumber: process.env.ADMIN_WHATSAPP_NUMBER || undefined,
    paymentAccounts: process.env.PAYMENT_ACCOUNTS || undefined,
  });

if (!parsed.success) {
  throw new Error(
    `Environment variable tidak lengkap (lihat .env.example):\n${z.prettifyError(parsed.error)}`,
  );
}

export const env = parsed.data;
