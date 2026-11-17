import { describe, expect, it } from "vitest";
import { agreedPackagePrice } from "./package-price";

describe("agreedPackagePrice", () => {
  it("keeps Basic at its fixed price", () => {
    expect(
      agreedPackagePrice({ priceIdr: 125_000, selfCheckout: true }, 99_000),
    ).toBe(125_000);
  });

  it("takes the agreed price for Medium and Pro", () => {
    expect(
      agreedPackagePrice({ priceIdr: 450_000, selfCheckout: false }, 500_000),
    ).toBe(500_000);
  });

  it("falls back to the list price when nothing was agreed", () => {
    expect(
      agreedPackagePrice({ priceIdr: 750_000, selfCheckout: false }, undefined),
    ).toBe(750_000);
  });
});
