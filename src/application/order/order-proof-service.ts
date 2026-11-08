import { isAdmin, type Profile } from "@/domain/account/profile";
import type { OrderView } from "./order-repository";

export interface PaymentProofStorage {
  /** Short-lived link to view a proof (the bucket is private). */
  createViewUrl(path: string): Promise<string | null>;
}

/** The team opens the customer's transfer proof from the order page. */
export class OrderProofService {
  constructor(private readonly proofs: PaymentProofStorage) {}

  async proofViewUrl(actor: Profile, order: OrderView): Promise<string | null> {
    if (!order.payment || !isAdmin(actor)) {
      return null;
    }
    return this.proofs.createViewUrl(order.payment.proofPath);
  }
}
