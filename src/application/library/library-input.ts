import { z } from "zod";

const MAX_JSON_LENGTH = 100_000;

/** A textarea holding JSON; parse errors become a field error instead of an exception. */
const jsonText = z
  .string()
  .max(MAX_JSON_LENGTH, "Isi JSON terlalu panjang.")
  .transform((text, context) => {
    try {
      return JSON.parse(text === "" ? "{}" : text) as unknown;
    } catch (error) {
      context.issues.push({
        code: "custom",
        input: text,
        message: `JSON tidak valid: ${error instanceof Error ? error.message : "periksa tanda kutip dan koma"}.`,
      });
      return z.NEVER;
    }
  });

/** Admin form for one library row (component or theme). */
export const libraryItemInputSchema = z.object({
  code: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, "Kode wajib diisi.")
    .max(40, "Kode maksimal 40 karakter.")
    .regex(/^[a-z0-9_-]+$/, "Kode hanya huruf kecil, angka, - dan _."),
  name: z
    .string()
    .trim()
    .min(1, "Nama wajib diisi.")
    .max(80, "Nama maksimal 80 karakter."),
  sortOrder: z.coerce
    .number("Urutan harus berupa angka.")
    .int("Urutan harus bilangan bulat.")
    .min(0, "Urutan tidak boleh negatif.")
    .max(9999, "Urutan maksimal 9999."),
  isActive: z.boolean(),
  availableToCustomers: z.boolean(),
  isAdvancedMedia: z.boolean(),
  defaultProps: jsonText,
  propsSchema: jsonText,
  layoutTemplate: jsonText,
});

export type LibraryItemInput = z.input<typeof libraryItemInputSchema>;
export type LibraryItemField = keyof z.output<typeof libraryItemInputSchema>;
export type LibraryItemForm = z.output<typeof libraryItemInputSchema>;
