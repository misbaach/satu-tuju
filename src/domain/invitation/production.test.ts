import { describe, expect, it } from "vitest";
import { isProductionStatus, PRODUCTION_STATUSES } from "./production";

describe("isProductionStatus", () => {
  it("accepts the database statuses and rejects anything else", () => {
    for (const status of PRODUCTION_STATUSES) {
      expect(isProductionStatus(status)).toBe(true);
    }
    expect(isProductionStatus("draft")).toBe(false);
  });
});
