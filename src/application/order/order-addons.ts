import type { OrderAddon } from "@/domain/order/order-draft";

/** The add-on part of the admin order form, already converted to numbers. */
export interface AddonFormValues {
  readonly blastAddonAmount: number;
  readonly blastAddonPriceIdr: number;
  readonly includeCustomization: boolean;
  readonly customizationNotes: string;
  readonly customizationPriceIdr: number;
}

/**
 * Shared by the server (OrderService) and the form's live total preview.
 * Kept free of zod so it can ship to the browser cheaply.
 */
export function toOrderAddons(form: AddonFormValues): OrderAddon[] {
  const addons: OrderAddon[] = [];
  if (form.blastAddonAmount > 0) {
    addons.push({
      type: "blast_quota",
      blastAmount: form.blastAddonAmount,
      priceIdr: form.blastAddonPriceIdr,
    });
  }
  if (form.includeCustomization) {
    addons.push({
      type: "customization",
      notes: form.customizationNotes,
      priceIdr: form.customizationPriceIdr,
    });
  }
  return addons;
}
