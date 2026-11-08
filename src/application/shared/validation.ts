import { z } from "zod";

export type FieldErrors<Field extends string> = Partial<Record<Field, string>>;

/** Keeps the first message per field, which is all a form needs to show. */
export function toFieldErrors<Field extends string>(
  error: z.ZodError<Record<Field, unknown>>,
): FieldErrors<Field> {
  const { fieldErrors } = z.flattenError(error);
  const result: FieldErrors<Field> = {};
  for (const [field, messages] of Object.entries(fieldErrors) as [
    Field,
    string[] | undefined,
  ][]) {
    const [first] = messages ?? [];
    if (first) {
      result[field] = first;
    }
  }
  return result;
}
