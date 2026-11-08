import { describe, expect, it } from "vitest";
import { parseCsv, parseGuestList, parseGuestRows } from "./guest-import";
import { MAX_IMPORT_ROWS } from "./guest-rules";

describe("parseGuestList", () => {
  it("reads comma-separated lines and normalises phone numbers", () => {
    const result = parseGuestList(
      "Budi Santoso, 0812-1111-2222, Teman Kerja\nSiti, +62 813 3333 4444, Keluarga Wanita",
    );
    expect(result.guests).toMatchObject([
      {
        line: 1,
        name: "Budi Santoso",
        phoneNumber: "6281211112222",
        groupName: "Teman Kerja",
      },
      {
        line: 2,
        name: "Siti",
        phoneNumber: "6281333334444",
        groupName: "Keluarga Wanita",
      },
    ]);
    expect(result.issues).toEqual([]);
  });

  it("reads a paste from Excel (tab-separated) and skips the header row", () => {
    const result = parseGuestList(
      "Nama\tNo HP\tGrup\nAndi\t081255556666\tTeman, Kuliah\n",
    );
    expect(result.guests).toMatchObject([
      {
        line: 2,
        name: "Andi",
        phoneNumber: "6281255556666",
        groupName: "Teman, Kuliah",
      },
    ]);
  });

  it("only requires the name", () => {
    expect(parseGuestList("Pak RT").guests).toMatchObject([
      { line: 1, name: "Pak RT", phoneNumber: null, groupName: null },
    ]);
  });

  it("keeps a group that contains the separator", () => {
    const [guest] = parseGuestList("Rina; 0812 7777 8888; Teman; SMA").guests;
    expect(guest?.groupName).toBe("Teman SMA");
  });

  it("reports bad lines with their line number and keeps the rest", () => {
    const result = parseGuestList(
      [
        "Budi, 081211112222",
        ", 081233334444",
        "Siti, bukan-nomor",
        "",
        "Andi",
      ].join("\n"),
    );
    expect(result.guests.map((guest) => guest.name)).toEqual(["Budi", "Andi"]);
    expect(result.issues).toEqual([
      { line: 2, text: ", 081233334444", problem: "missing_name" },
      { line: 3, text: "Siti, bukan-nomor", problem: "invalid_phone" },
    ]);
  });

  it("reports a phone number repeated in the same paste", () => {
    const result = parseGuestList(
      "Budi, 081211112222\nBu Budi, +62 812 1111 2222",
    );
    expect(result.guests).toHaveLength(1);
    expect(result.issues).toEqual([
      {
        line: 2,
        text: "Bu Budi, +62 812 1111 2222",
        problem: "duplicate_phone",
      },
    ]);
  });

  it("stops at the per-import row limit", () => {
    const text = Array.from(
      { length: MAX_IMPORT_ROWS + 5 },
      (_, index) => `Tamu ${index}`,
    ).join("\n");
    const result = parseGuestList(text);
    expect(result.guests).toHaveLength(MAX_IMPORT_ROWS);
    expect(result.truncated).toBe(true);
  });
});

describe("parseGuestRows", () => {
  const header = [
    "Nomor urut",
    "Name",
    "Deskripsi",
    "Kategori",
    "Email",
    "Whatsapp Number",
  ];

  it("reads the spreadsheet columns by their header, in any order", () => {
    const result = parseGuestRows([
      header,
      ["B1", "Laila", "Teman SMA", "VVIP", "Laila@Gmail.com", "082198765432"],
      ["B2", "Eri", "", "Reguler", "", ""],
    ]);
    expect(result.issues).toEqual([]);
    expect(result.guests).toEqual([
      {
        line: 2,
        name: "Laila",
        phoneNumber: "6282198765432",
        groupName: null,
        email: "laila@gmail.com",
        description: "Teman SMA",
        category: "vvip",
        sortCode: "B1",
      },
      {
        line: 3,
        name: "Eri",
        phoneNumber: null,
        groupName: null,
        email: null,
        description: null,
        category: "regular",
        sortCode: "B2",
      },
    ]);
  });

  it("reports a bad email with the row number", () => {
    const result = parseGuestRows([
      ["Nama", "Email", "Grup"],
      ["Dewi", "dewi-at-gmail", "Keluarga"],
    ]);
    expect(result.guests).toEqual([]);
    expect(result.issues).toEqual([
      {
        line: 2,
        text: "Dewi, dewi-at-gmail, Keluarga",
        problem: "invalid_email",
      },
    ]);
  });
});

describe("parseCsv", () => {
  it("handles quotes, semicolons and Excel's byte order mark", () => {
    const csv = `\uFEFFNama;Deskripsi\r\n"Budi; Sr.";"Kata ""halo"""\r\n`;
    expect(parseCsv(csv)).toEqual([
      ["Nama", "Deskripsi"],
      ["Budi; Sr.", 'Kata "halo"'],
    ]);
  });

  it("reads commas and a last line without a line break", () => {
    expect(parseCsv("Nama,Email\nAni,ani@contoh.id")).toEqual([
      ["Nama", "Email"],
      ["Ani", "ani@contoh.id"],
    ]);
  });
});
