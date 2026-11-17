import { describe, expect, it } from "vitest";
import { parseCsv, parseGuestRows } from "@/domain/guest/guest-import";
import { formatBytes, templateCsv } from "./import-template";

/** Characterization: "Unduh contoh" and the file size under "Tinjau Tamu". */
describe("templateCsv", () => {
  it("is the header and three example guests, with a BOM and CRLF lines", () => {
    expect(templateCsv()).toBe(
      [
        "﻿Nomor urut,Nama,Deskripsi,Kategori,Email,Nomor WhatsApp,Grup",
        "B1,Laila,Teman SMA,VVIP,laila@gmail.com,082198765432,",
        "B2,Sari,,VIP,,081312345678,Keluarga",
        "B3,Budi,,Regular,,,",
      ].join("\r\n"),
    );
  });

  it("imports as three guests without problems", () => {
    const parsed = parseGuestRows(parseCsv(templateCsv()));
    expect(parsed.guests.map((guest) => guest.name)).toEqual([
      "Laila",
      "Sari",
      "Budi",
    ]);
    expect(parsed.issues).toEqual([]);
  });
});

describe("formatBytes", () => {
  it("shows kilobytes below a megabyte, megabytes from there", () => {
    expect(formatBytes(0)).toBe("0.00 KB");
    expect(formatBytes(1536)).toBe("1.50 KB");
    expect(formatBytes(1024 * 1024 - 1)).toBe("1024.00 KB");
    expect(formatBytes(1024 * 1024)).toBe("1.00 MB");
    expect(formatBytes(5 * 1024 * 1024 + 512 * 1024)).toBe("5.50 MB");
  });
});
