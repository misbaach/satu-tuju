import { z } from "zod";
import { emailField, rupiahField } from "@/application/shared/fields";

const MAX_CUSTOMIZATION_NOTES_LENGTH = 500;

/** Admin form for recording an order the customer agreed to over WhatsApp. */
export const createOrderSchema = z.object({
  customerEmail: emailField,
  packageId: z.uuid("Pilih paket."),
  /**
   * "Harga paket final": the price agreed over WhatsApp for Medium and Pro (their list
   * price is a range or a starting price). Empty keeps the list price; Basic always does.
   */
  packagePriceIdr: z.preprocess(
    (value) => (value === "" || value === undefined ? null : value),
    rupiahField.nullable(),
  ),
  blastAddonAmount: z.coerce
    .number("Jumlah tambahan blast harus berupa angka.")
    .int("Jumlah tambahan blast harus bilangan bulat.")
    .min(0, "Jumlah tambahan blast tidak boleh negatif."),
  blastAddonPriceIdr: rupiahField,
  includeCustomization: z.boolean(),
  customizationNotes: z
    .string()
    .trim()
    .max(
      MAX_CUSTOMIZATION_NOTES_LENGTH,
      `Catatan maksimal ${MAX_CUSTOMIZATION_NOTES_LENGTH} karakter.`,
    ),
  customizationPriceIdr: rupiahField,
});

export type CreateOrderInput = z.input<typeof createOrderSchema>;
export type CreateOrderField = keyof z.output<typeof createOrderSchema>;
