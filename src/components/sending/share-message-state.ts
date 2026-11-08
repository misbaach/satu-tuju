export type ShareMessageState =
  | { readonly kind: "idle" }
  | { readonly kind: "saved" }
  | { readonly kind: "error"; readonly message: string };
