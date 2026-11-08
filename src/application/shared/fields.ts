import { z } from "zod";

/** Shared input fields so every form validates them the same way. */
export const emailField = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email("Format email tidak valid."));

/** Whole rupiah amount from a form field; empty input counts as 0. */
export const rupiahField = z.coerce
  .number("Harga harus berupa angka.")
  .int("Harga harus bilangan bulat rupiah.")
  .min(0, "Harga tidak boleh negatif.");
