import { describe, expect, it } from "vitest";
import { amountDueIdr, isPdfProof } from "./payment";

describe("amountDueIdr", () => {
  it("adds the unique code to the total", () => {
    expect(amountDueIdr(349_000, 127)).toBe(349_127);
  });

  it("is the total for orders recorded without a code", () => {
    expect(amountDueIdr(99_000, null)).toBe(99_000);
  });
});

describe("isPdfProof", () => {
  it("recognises PDF receipts, whatever the case", () => {
    expect(isPdfProof("order/bukti.pdf")).toBe(true);
    expect(isPdfProof("order/bukti.PDF")).toBe(true);
    expect(isPdfProof("order/bukti.jpg")).toBe(false);
  });
});
