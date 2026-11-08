import { describe, expect, it, vi } from "vitest";
import type { Profile } from "@/domain/account/profile";
import {
  OrderProofService,
  type PaymentProofStorage,
} from "./order-proof-service";
import type { OrderView } from "./order-repository";

const admin: Profile = {
  id: "admin-1",
  email: "admin@example.com",
  fullName: "Admin",
  role: "admin",
};
const customer: Profile = { ...admin, id: "cust-1", role: "customer" };

const ORDER_ID = "20000000-0000-0000-0000-000000000001";

const order: OrderView = {
  id: ORDER_ID,
  status: "awaiting_verification",
  createdAt: "2026-10-28T00:00:00Z",
  verifiedAt: null,
  customer: { id: customer.id, email: customer.email, fullName: "Andi" },
  package: { code: "premium", name: "Premium", priceIdr: 349_000 },
  totalBlastQuota: 200,
  totalPriceIdr: 349_000,
  uniqueCode: 127,
  themeCode: "klasik",
  payment: {
    proofPath: `${ORDER_ID}/bukti.jpg`,
    submittedAt: "2026-10-28T01:00:00Z",
  },
  addons: [],
  invitation: null,
};

function setup(current: OrderView = order) {
  const proofs: PaymentProofStorage = {
    createViewUrl: vi.fn(async () => "https://storage.test/view"),
  };
  return { service: new OrderProofService(proofs), proofs, current };
}

describe("OrderProofService.proofViewUrl", () => {
  it("shows the proof to admins", async () => {
    const { service, proofs } = setup();
    expect(await service.proofViewUrl(admin, order)).toBe(
      "https://storage.test/view",
    );
    expect(proofs.createViewUrl).toHaveBeenCalledWith(`${ORDER_ID}/bukti.jpg`);
  });

  it("returns null without a proof, for customers, and when the link fails", async () => {
    const { service, proofs } = setup();
    expect(await service.proofViewUrl(admin, { ...order, payment: null })).toBe(
      null,
    );
    expect(await service.proofViewUrl(customer, order)).toBe(null);
    vi.mocked(proofs.createViewUrl).mockResolvedValueOnce(null);
    expect(await service.proofViewUrl(admin, order)).toBe(null);
  });
});
