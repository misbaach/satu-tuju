import { describe, expect, it } from "vitest";
import {
  assertOrderTransition,
  InvalidOrderTransitionError,
  isOrderActive,
  nextOrderStatuses,
  type OrderStatus,
} from "./order-status";

describe("order status transitions", () => {
  it.each<[OrderStatus, OrderStatus]>([
    ["awaiting_payment", "awaiting_verification"],
    ["awaiting_payment", "paid"],
    ["awaiting_verification", "paid"],
    ["awaiting_verification", "awaiting_payment"],
    ["paid", "in_progress"],
    ["in_progress", "completed"],
  ])("allows %s -> %s", (from, to) => {
    expect(() => assertOrderTransition(from, to)).not.toThrow();
  });

  it.each<[OrderStatus, OrderStatus]>([
    ["awaiting_payment", "completed"],
    ["paid", "awaiting_payment"],
    ["completed", "in_progress"],
    ["paid", "paid"],
  ])("rejects %s -> %s", (from, to) => {
    expect(() => assertOrderTransition(from, to)).toThrow(
      InvalidOrderTransitionError,
    );
  });

  it("has no next step once completed", () => {
    expect(nextOrderStatuses("completed")).toEqual([]);
  });
});

describe("isOrderActive", () => {
  it("is active only after payment is verified", () => {
    expect(isOrderActive("awaiting_payment")).toBe(false);
    expect(isOrderActive("awaiting_verification")).toBe(false);
    expect(isOrderActive("paid")).toBe(true);
    expect(isOrderActive("completed")).toBe(true);
  });
});
