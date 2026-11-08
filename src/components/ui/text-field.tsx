import type { ComponentProps } from "react";
import { Field } from "./form-field";

type TextFieldProps = Omit<ComponentProps<"input">, "id" | "name" | "ref"> & {
  readonly name: string;
  readonly label: string;
  readonly error?: string | undefined;
};

/** Thin wrapper kept for the auth and admin forms. */
export function TextField({
  name,
  label,
  error,
  ...inputProps
}: TextFieldProps) {
  return <Field name={name} label={label} error={error} {...inputProps} />;
}
