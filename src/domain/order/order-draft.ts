import type { LinkMode } from "@/domain/invitation/invitation-link";
import { DomainError } from "@/domain/shared/domain-error";
import { calculateTotalBlastQuota } from "./blast-quota";

export type OrderAddon =
  | {
      readonly type: "blast_quota";
      readonly blastAmount: number;
      readonly priceIdr: number;
    }
  | {
      readonly type: "customization";
      readonly notes: string;
      readonly priceIdr: number;
    };

export interface OrderablePackage {
  readonly id: string;
  readonly linkMode: LinkMode;
  readonly blastQuota: number;
  readonly priceIdr: number;
}

export interface OrderDraft {
  readonly packageId: string;
  readonly totalBlastQuota: number;
  readonly totalPriceIdr: number;
  readonly addons: readonly OrderAddon[];
}

export class InvalidPriceError extends DomainError {
  constructor(price: number) {
    super(
      "INVALID_PRICE",
      `Harga harus bilangan bulat rupiah dan tidak negatif (diterima: ${price}).`,
    );
  }
}

/** Basic invitations use one shared link, so there is nothing to blast. */
export class BlastAddonNotAllowedError extends DomainError {
  constructor() {
    super(
      "BLAST_ADDON_NOT_ALLOWED",
      "Kuota kirim WhatsApp tambahan hanya untuk paket dengan link personal per tamu.",
    );
  }
}

export class DuplicateCustomizationAddonError extends DomainError {
  constructor() {
    super(
      "DUPLICATE_CUSTOMIZATION_ADDON",
      "Add-on kustomisasi hanya boleh satu per pesanan.",
    );
  }
}

function assertValidPrice(price: number): void {
  if (!Number.isInteger(price) || price < 0) {
    throw new InvalidPriceError(price);
  }
}

/** Validates the add-ons against the package and computes the order totals. */
export function buildOrderDraft(
  pkg: OrderablePackage,
  addons: readonly OrderAddon[],
): OrderDraft {
  const blastAmounts: number[] = [];
  let customizationCount = 0;

  for (const addon of addons) {
    assertValidPrice(addon.priceIdr);
    if (addon.type === "blast_quota") {
      if (pkg.linkMode !== "per_guest") {
        throw new BlastAddonNotAllowedError();
      }
      blastAmounts.push(addon.blastAmount);
    } else {
      customizationCount += 1;
    }
  }
  if (customizationCount > 1) {
    throw new DuplicateCustomizationAddonError();
  }

  return {
    packageId: pkg.id,
    totalBlastQuota: calculateTotalBlastQuota(pkg.blastQuota, blastAmounts),
    totalPriceIdr: addons.reduce(
      (total, addon) => total + addon.priceIdr,
      pkg.priceIdr,
    ),
    addons,
  };
}
