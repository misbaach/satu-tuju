import { beforeEach, describe, expect, it, vi } from "vitest";

const refresh = vi.fn();
vi.mock("next/cache", () => ({ refresh }));

const { NOT_FOUND, refusedState, savedState } = await import(
  "./action-results"
);

beforeEach(() => refresh.mockClear());

describe("savedState", () => {
  it("reloads the page data and counts the save", () => {
    expect(savedState({ savedCount: 2 }, "Tamu tersimpan.")).toEqual({
      ok: true,
      message: "Tamu tersimpan.",
      savedCount: 3,
    });
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it("starts counting from the first save", () => {
    expect(savedState({}, "Grup tersimpan.").savedCount).toBe(1);
  });
});

describe("refusedState", () => {
  it("keeps the count and marks the fields, without reloading", () => {
    expect(
      refusedState({ savedCount: 2 }, "Periksa isian yang ditandai.", {
        name: "Wajib diisi.",
      }),
    ).toEqual({
      ok: false,
      message: "Periksa isian yang ditandai.",
      fieldErrors: { name: "Wajib diisi." },
      savedCount: 2,
    });
    expect(refresh).not.toHaveBeenCalled();
  });

  it("leaves fieldErrors out when there are none", () => {
    expect(refusedState({}, "Template tidak valid.", undefined)).toEqual({
      ok: false,
      message: "Template tidak valid.",
      savedCount: 0,
    });
  });
});

describe("NOT_FOUND", () => {
  it("is a failure with the shared message", () => {
    expect(NOT_FOUND.ok).toBe(false);
    expect(NOT_FOUND.message).toBeTruthy();
  });
});
