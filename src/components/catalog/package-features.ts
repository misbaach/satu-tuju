import { formatRupiah } from "@/components/ui/format";
import type { CatalogPackage } from "@/domain/catalog/package-catalog";

/** "Rp125.000", "Rp450.000 – Rp550.000" or "Mulai Rp750.000". */
export function packagePriceText(
  pkg: Pick<CatalogPackage, "priceIdr" | "priceMaxIdr" | "priceFrom">,
): string {
  const price = formatRupiah(pkg.priceIdr);
  if (pkg.priceMaxIdr !== null && pkg.priceMaxIdr > pkg.priceIdr) {
    return `${price} – ${formatRupiah(pkg.priceMaxIdr)}`;
  }
  return pkg.priceFrom ? `Mulai ${price}` : price;
}

/** "Basic Standard Motion" on the Basic card reads "Standard Motion". */
export function variantLabel(name: string, tierTitle: string): string {
  const prefix = `${tierTitle} `;
  return name.startsWith(prefix) && name.length > prefix.length
    ? name.slice(prefix.length)
    : name;
}
