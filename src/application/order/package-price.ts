/**
 * The package's price on a manual order: Basic (self-checkout) keeps its fixed price;
 * Medium and Pro take the price agreed with the customer, or the list price if none.
 */
export function agreedPackagePrice(
  pkg: { readonly priceIdr: number; readonly selfCheckout: boolean },
  agreed: number | null | undefined,
): number {
  return pkg.selfCheckout || agreed == null ? pkg.priceIdr : agreed;
}
