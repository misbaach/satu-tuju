import { readFormChecked, readFormText } from "@/app/_shared/form-data";
import type { LibraryItemRecord } from "@/application/library/library-admin-ports";
import type { LibraryItemField } from "@/application/library/library-input";
import type { FieldErrors } from "@/application/shared/validation";

/** Form values as typed (JSON fields stay text until the server parses them). */
export interface LibraryFormValues {
  readonly code: string;
  readonly name: string;
  readonly sortOrder: string;
  readonly isActive: boolean;
  readonly availableToCustomers: boolean;
  readonly isAdvancedMedia: boolean;
  readonly defaultProps: string;
  readonly propsSchema: string;
  readonly layoutTemplate: string;
}

export interface LibraryFormState {
  readonly values: LibraryFormValues;
  readonly fieldErrors: FieldErrors<LibraryItemField>;
  readonly message?: { readonly ok: boolean; readonly text: string };
}

const pretty = (value: unknown) => JSON.stringify(value ?? {}, null, 2);

export const EMPTY_LIBRARY_VALUES: LibraryFormValues = {
  code: "",
  name: "",
  sortOrder: "100",
  isActive: true,
  availableToCustomers: true,
  isAdvancedMedia: false,
  defaultProps: "{}",
  propsSchema: pretty({ fields: {} }),
  layoutTemplate: pretty({ root: { props: {} }, content: [] }),
};

export function valuesFromRecord(record: LibraryItemRecord): LibraryFormValues {
  return {
    code: record.code,
    name: record.name,
    sortOrder: String(record.sortOrder),
    isActive: record.isActive,
    availableToCustomers: record.availableToCustomers,
    isAdvancedMedia: record.isAdvancedMedia,
    defaultProps: pretty(record.defaultProps),
    propsSchema: pretty(record.propsSchema),
    layoutTemplate: pretty(record.layoutTemplate),
  };
}

export function readLibraryForm(formData: FormData): LibraryFormValues {
  const text = (name: keyof LibraryFormValues) => readFormText(formData, name);
  const checked = (name: keyof LibraryFormValues) =>
    readFormChecked(formData, name);
  return {
    code: text("code"),
    name: text("name"),
    sortOrder: text("sortOrder"),
    isActive: checked("isActive"),
    availableToCustomers: checked("availableToCustomers"),
    isAdvancedMedia: checked("isAdvancedMedia"),
    defaultProps: text("defaultProps"),
    propsSchema: text("propsSchema"),
    layoutTemplate: text("layoutTemplate"),
  };
}
