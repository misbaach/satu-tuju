import { describe, expect, it } from "vitest";
import {
  filterQueryString,
  filterSummary,
  guestFilterFrom,
  hasActiveFilter,
  hrefFor,
} from "./guest-filter-url";

const PATH = "/dashboard/undangan/u-1/tamu";
const EVERYTHING = {
  search: "andi",
  status: "attending",
  category: "vip",
  groupName: "Keluarga",
  page: 1,
} as const;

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

/** Characterization: the filters written back into links, as they are today. */
describe("hrefFor", () => {
  it("is the bare path without filters on page 1", () => {
    expect(hrefFor(PATH, { page: 1 }, false)).toBe(PATH);
  });

  it("writes every filter in a fixed order", () => {
    expect(hrefFor(PATH, EVERYTHING, false)).toBe(
      `${PATH}?cari=andi&status=attending&kategori=vip&grup=Keluarga`,
    );
  });

  it("leaves the group out on a group's own page (it is in the path)", () => {
    expect(hrefFor(PATH, EVERYTHING, true)).toBe(
      `${PATH}?cari=andi&status=attending&kategori=vip`,
    );
  });

  it("adds the page only after page 1", () => {
    expect(hrefFor(PATH, { page: 1 }, false, 1)).toBe(PATH);
    expect(hrefFor(PATH, { search: "andi", page: 1 }, false, 2)).toBe(
      `${PATH}?cari=andi&halaman=2`,
    );
  });

  it("encodes spaces and symbols", () => {
    expect(hrefFor(PATH, { search: "Andy & Zhea", page: 1 }, false)).toBe(
      `${PATH}?cari=Andy+%26+Zhea`,
    );
  });

  it("round-trips through guestFilterFrom", () => {
    const query = Object.fromEntries(
      new URLSearchParams(hrefFor(PATH, EVERYTHING, false, 3).split("?")[1]),
    );
    expect(guestFilterFrom(query)).toEqual({ ...EVERYTHING, page: 3 });
  });
});

describe("filterQueryString", () => {
  it("is empty without filters", () => {
    expect(filterQueryString({ page: 4 }, false)).toBe("");
  });

  it("matches the link's query, without the page", () => {
    expect(filterQueryString({ ...EVERYTHING, page: 4 }, false)).toBe(
      "cari=andi&status=attending&kategori=vip&grup=Keluarga",
    );
    expect(filterQueryString(EVERYTHING, true)).toBe(
      "cari=andi&status=attending&kategori=vip",
    );
  });
});

describe("filterSummary", () => {
  it("names the unfiltered list", () => {
    expect(filterSummary({ page: 1 }, false)).toBe("Semua tamu");
  });

  it("joins the filters in reading order", () => {
    expect(filterSummary(EVERYTHING, false)).toBe(
      '"andi" · Hadir · VIP · Keluarga',
    );
    expect(filterSummary(EVERYTHING, true)).toBe('"andi" · Hadir · VIP');
  });
});

describe("hasActiveFilter", () => {
  it("is false for the plain list, whatever the page", () => {
    expect(hasActiveFilter({ page: 3 }, false)).toBe(false);
  });

  it("is true for any one filter", () => {
    expect(hasActiveFilter({ search: "a", page: 1 }, false)).toBe(true);
    expect(hasActiveFilter({ status: "sent", page: 1 }, false)).toBe(true);
    expect(hasActiveFilter({ category: "vip", page: 1 }, false)).toBe(true);
    expect(hasActiveFilter({ groupName: "X", page: 1 }, false)).toBe(true);
  });

  it("does not count the group on the group's own page", () => {
    expect(hasActiveFilter({ groupName: "X", page: 1 }, true)).toBe(false);
  });
});
