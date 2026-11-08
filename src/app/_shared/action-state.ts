/** Result shape shared by the brief form's server actions. */
export interface FormActionState {
  readonly result?: { readonly ok: boolean; readonly message: string };
  readonly fieldErrors?: Readonly<Record<string, string>>;
}
