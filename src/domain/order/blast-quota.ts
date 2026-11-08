import { DomainError } from "@/domain/shared/domain-error";

export const BLAST_ADDON_STEP = 100;

export class InvalidBlastAddonError extends DomainError {
  constructor(amount: number) {
    super(
      "INVALID_BLAST_ADDON",
      `Kuota kirim WhatsApp tambahan harus kelipatan ${BLAST_ADDON_STEP} dan lebih dari 0 (diterima: ${amount}).`,
    );
  }
}

export class InvalidBlastUsageError extends DomainError {
  constructor(used: number) {
    super(
      "INVALID_BLAST_USAGE",
      `Jumlah blast terpakai tidak valid (diterima: ${used}).`,
    );
  }
}

function isNonNegativeInteger(value: number): boolean {
  return Number.isInteger(value) && value >= 0;
}

export function assertValidBlastAddon(amount: number): void {
  if (
    !Number.isInteger(amount) ||
    amount <= 0 ||
    amount % BLAST_ADDON_STEP !== 0
  ) {
    throw new InvalidBlastAddonError(amount);
  }
}

/** Total quota = the package's built-in quota plus every purchased blast add-on. */
export function calculateTotalBlastQuota(
  packageQuota: number,
  addonAmounts: readonly number[],
): number {
  if (!isNonNegativeInteger(packageQuota)) {
    throw new RangeError(`Kuota paket tidak valid: ${packageQuota}`);
  }
  for (const amount of addonAmounts) {
    assertValidBlastAddon(amount);
  }
  return addonAmounts.reduce((total, amount) => total + amount, packageQuota);
}

export function calculateRemainingBlastQuota(
  totalQuota: number,
  used: number,
): number {
  if (!isNonNegativeInteger(used) || used > totalQuota) {
    throw new InvalidBlastUsageError(used);
  }
  return totalQuota - used;
}
