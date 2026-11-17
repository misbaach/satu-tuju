export type AddNamesState =
  | { readonly kind: "idle" }
  | {
      readonly kind: "error";
      readonly message: string;
      /** What was typed, so the list is not lost. */
      readonly names: string;
      readonly salutation: string;
    }
  | {
      readonly kind: "added";
      readonly addedCount: number;
      readonly existingCount: number;
      readonly tooLong: readonly string[];
      /** Added without a number: what followed the comma was not one. */
      readonly invalidPhones: readonly string[];
      readonly truncated: boolean;
      readonly salutation: string;
    };
