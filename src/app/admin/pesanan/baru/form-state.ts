import { readFormChecked, readFormText } from "@/app/_shared/form-data";
import type { CreateOrderField } from "@/application/order/order-input";
import type { FieldErrors } from "@/application/shared/validation";

export interface CreateOrderFormValues {
  readonly customerEmail: string;
  readonly packageId: string;
  /** "Harga paket final" (Medium, Pro). */
  readonly packagePriceIdr: string;
  readonly blastAddonAmount: string;
  readonly blastAddonPriceIdr: string;
  readonly includeCustomization: boolean;
  readonly customizationNotes: string;
  readonly customizationPriceIdr: string;
}

export interface CreateOrderFormState {
  readonly values: CreateOrderFormValues;
  readonly fieldErrors: FieldErrors<CreateOrderField>;
}

export const INITIAL_CREATE_ORDER_STATE: CreateOrderFormState = {
  values: {
    customerEmail: "",
    packageId: "",
    packagePriceIdr: "",
    blastAddonAmount: "0",
    blastAddonPriceIdr: "0",
    includeCustomization: false,
    customizationNotes: "",
    customizationPriceIdr: "0",
  },
  fieldErrors: {},
};

export function readCreateOrderForm(formData: FormData): CreateOrderFormValues {
  const text = (name: keyof CreateOrderFormValues) =>
    readFormText(formData, name);
  return {
    customerEmail: text("customerEmail"),
    packageId: text("packageId"),
    packagePriceIdr: text("packagePriceIdr").replace(/\D/g, ""),
    blastAddonAmount: text("blastAddonAmount"),
    blastAddonPriceIdr: text("blastAddonPriceIdr"),
    includeCustomization: readFormChecked(formData, "includeCustomization"),
    customizationNotes: text("customizationNotes"),
    customizationPriceIdr: text("customizationPriceIdr"),
  };
}
