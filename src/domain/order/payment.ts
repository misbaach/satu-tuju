/**
 * Manual bank transfer for self-service orders. The customer transfers the order total plus
 * a unique code (Rp 1–999) so an admin can recognise the payment in the bank statement.
 */

/** Private bucket for transfer proofs; objects live at "<order_id>/<file>". */
export const PAYMENT_PROOF_BUCKET = "payment-proofs";

/** Same limit as the bucket; a phone screenshot or a PDF receipt fits easily. */
export const MAX_PROOF_BYTES = 5 * 1024 * 1024;

export const PROOF_EXTENSIONS: Readonly<Record<string, string>> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/pdf": "pdf",
};

/** A transfer destination shown at checkout (configured per deployment). */
export interface BankAccount {
  readonly bank: string;
  readonly number: string;
  readonly holder: string;
}

export function amountDueIdr(
  totalPriceIdr: number,
  uniqueCode: number | null,
): number {
  return totalPriceIdr + (uniqueCode ?? 0);
}

export type ProofFileProblem = "type" | "size";

export function checkProofFile(file: {
  readonly contentType: string;
  readonly size: number;
}): ProofFileProblem | null {
  if (!Object.hasOwn(PROOF_EXTENSIONS, file.contentType)) return "type";
  if (file.size <= 0 || file.size > MAX_PROOF_BYTES) return "size";
  return null;
}

/** Only files uploaded into this order's folder may be submitted for it. */
export function isProofPathFor(orderId: string, path: string): boolean {
  const prefix = `${orderId}/`;
  return (
    path.startsWith(prefix) &&
    /^[A-Za-z0-9_.-]+$/.test(path.slice(prefix.length))
  );
}

export function isPdfProof(path: string): boolean {
  return path.toLowerCase().endsWith(".pdf");
}
