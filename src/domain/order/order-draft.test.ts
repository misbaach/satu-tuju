import { describe, expect, it } from "vitest";
import { InvalidBlastAddonError } from "./blast-quota";
import {
  BlastAddonNotAllowedError,
  buildOrderDraft,
  DuplicateCustomizationAddonError,
  InvalidPriceError,
  type OrderablePackage,
} from "./order-draft";

const premium: OrderablePackage = {
  id: "premium",
  linkMode: "per_guest",
  blastQuota: 200,
  priceIdr: 349_000,
};
const basic: OrderablePackage = {
  id: "basic",
  linkMode: "public",
  blastQuota: 0,
  priceIdr: 99_000,
};

describe("buildOrderDraft", () => {
  it("uses the package defaults when there are no add-ons", () => {
    expect(buildOrderDraft(premium, [])).toEqual({
      packageId: "premium",
      totalBlastQuota: 200,
      totalPriceIdr: 349_000,
      addons: [],
    });
  });

  it("adds blast quota and add-on prices to the totals", () => {
    const draft = buildOrderDraft(premium, [
      { type: "blast_quota", blastAmount: 200, priceIdr: 150_000 },
      { type: "customization", notes: "Tema emas", priceIdr: 50_000 },
    ]);
    expect(draft.totalBlastQuota).toBe(400);
    expect(draft.totalPriceIdr).toBe(549_000);
  });

  it("allows a customization add-on on Basic", () => {
    const draft = buildOrderDraft(basic, [
      { type: "customization", notes: "Ganti warna", priceIdr: 25_000 },
    ]);
    expect(draft.totalPriceIdr).toBe(124_000);
    expect(draft.totalBlastQuota).toBe(0);
  });

  it("rejects blast add-ons on a shared-link (Basic) package", () => {
    expect(() =>
      buildOrderDraft(basic, [
        { type: "blast_quota", blastAmount: 100, priceIdr: 0 },
      ]),
    ).toThrow(BlastAddonNotAllowedError);
  });

  it("rejects blast add-ons that are not multiples of 100", () => {
    expect(() =>
      buildOrderDraft(premium, [
        { type: "blast_quota", blastAmount: 150, priceIdr: 0 },
      ]),
    ).toThrow(InvalidBlastAddonError);
  });

  it.each([-1, 10.5])("rejects price %s", (priceIdr) => {
    expect(() =>
      buildOrderDraft(premium, [
        { type: "customization", notes: "", priceIdr },
      ]),
    ).toThrow(InvalidPriceError);
  });

  it("allows only one customization add-on", () => {
    expect(() =>
      buildOrderDraft(premium, [
        { type: "customization", notes: "A", priceIdr: 0 },
        { type: "customization", notes: "B", priceIdr: 0 },
      ]),
    ).toThrow(DuplicateCustomizationAddonError);
  });
});
