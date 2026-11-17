import { describe, expect, it } from "vitest";
import {
  calculateRemainingBlastQuota,
  calculateTotalBlastQuota,
  InvalidBlastAddonError,
  InvalidBlastUsageError,
} from "./blast-quota";

describe("calculateTotalBlastQuota", () => {
  it("returns the package quota when there are no add-ons", () => {
    expect(calculateTotalBlastQuota(100, [])).toBe(100);
  });

  it("adds every add-on to the package quota", () => {
    expect(calculateTotalBlastQuota(200, [100, 300])).toBe(600);
  });

  it.each([0, -100, 30, 120, 100.5])("rejects add-on amount %s", (amount) => {
    expect(() => calculateTotalBlastQuota(100, [amount])).toThrow(
      InvalidBlastAddonError,
    );
  });

  it("rejects a negative package quota", () => {
    expect(() => calculateTotalBlastQuota(-1, [])).toThrow(RangeError);
  });
});

describe("calculateRemainingBlastQuota", () => {
  it("subtracts used blasts from the total", () => {
    expect(calculateRemainingBlastQuota(200, 75)).toBe(125);
  });

  it("allows the quota to be fully used", () => {
    expect(calculateRemainingBlastQuota(100, 100)).toBe(0);
  });

  it.each([-1, 101, 1.5])("rejects usage %s", (used) => {
    expect(() => calculateRemainingBlastQuota(100, used)).toThrow(
      InvalidBlastUsageError,
    );
  });
});
