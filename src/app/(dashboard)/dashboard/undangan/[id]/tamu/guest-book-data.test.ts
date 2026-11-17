import { describe, expect, it, vi } from "vitest";

// The module also holds the page loader, which only runs on the server and reads the
// site's settings when it is imported. Neither matters to the function under test.
vi.mock("server-only", () => ({}));
vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://contoh.test");
vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://supabase.contoh.test");
vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "kunci-uji");

const { guestFilterFrom } = await import("./guest-book-data");

/** Characterization: the guest pages' query string, as it is read today. */
describe("guestFilterFrom", () => {
  it("starts on page 1 with no filters", () => {
    expect(guestFilterFrom({})).toEqual({ page: 1 });
  });

  it("reads search, group, category, status and page", () => {
    expect(
      guestFilterFrom({
        cari: "andi",
        grup: "Keluarga",
        kategori: "vip",
        status: "attending",
        halaman: "3",
      }),
    ).toEqual({
      search: "andi",
      groupName: "Keluarga",
      category: "vip",
      status: "attending",
      page: 3,
    });
  });

  it("drops a category or status it does not know", () => {
    expect(guestFilterFrom({ kategori: "raja", status: "terbang" })).toEqual({
      page: 1,
    });
  });

  it("takes the first value when a parameter is repeated", () => {
    expect(guestFilterFrom({ cari: ["andi", "budi"] })).toEqual({
      search: "andi",
      page: 1,
    });
  });

  it("ignores empty values", () => {
    expect(guestFilterFrom({ cari: "", grup: "" })).toEqual({ page: 1 });
  });

  it("falls back to page 1 for a page that is not a positive number", () => {
    for (const halaman of ["0", "-2", "abc", ""]) {
      expect(guestFilterFrom({ halaman }).page).toBe(1);
    }
  });
});
