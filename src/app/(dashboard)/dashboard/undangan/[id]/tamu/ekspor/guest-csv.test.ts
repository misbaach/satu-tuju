import { describe, expect, it } from "vitest";
import type { GuestView } from "@/application/guest/guest-repository";
import { formatDateTime } from "@/components/ui/format";
import { guestsCsv } from "./guest-csv";

const CREATED = "2026-11-01T03:00:00Z";

function guest(fields: Partial<GuestView> = {}): GuestView {
  return {
    id: "g-1",
    name: "Andi",
    phoneNumber: null,
    groupName: null,
    email: null,
    description: null,
    category: "regular",
    sortCode: null,
    eventTitles: null,
    invitationSentAt: null,
    openCount: 0,
    lastOpenedAt: null,
    accessToken: "token",
    rsvp: null,
    createdAt: CREATED,
    ...fields,
  };
}

const lines = (csv: string) => csv.split("\r\n");

/** Characterization: the "Ekspor" CSV, as the route built it. */
describe("guestsCsv", () => {
  it("starts with the import's columns plus status, count, events and date", () => {
    expect(lines(guestsCsv([], null))).toEqual([
      "Nomor urut,Nama,Deskripsi,Kategori,Email,Whatsapp Number,Grup,Status,Jumlah,Acara,Ditambahkan",
    ]);
  });

  it("writes one guest per line in the header's order", () => {
    const csv = guestsCsv(
      [
        guest({
          sortCode: "07",
          description: "Teman kuliah",
          category: "vip",
          email: "andi@contoh.test",
          phoneNumber: "6281234567890",
          groupName: "Teman",
          rsvp: { status: "attending", pax: 3, events: ["Akad", "Resepsi"] },
        }),
      ],
      null,
    );
    expect(lines(csv)[1]).toBe(
      `07,Andi,Teman kuliah,VIP,andi@contoh.test,6281234567890,Teman,Hadir,3,"Akad, Resepsi","${formatDateTime(CREATED)}"`,
    );
  });

  it("leaves the count empty unless the guest is coming", () => {
    const declined = guest({
      rsvp: { status: "not_attending", pax: null, events: [] },
    });
    expect(lines(guestsCsv([declined], null))[1]?.split(",")[8]).toBe("");
    const coming = guest({
      rsvp: { status: "attending", pax: null, events: [] },
    });
    expect(lines(guestsCsv([coming], null))[1]?.split(",")[8]).toBe("1");
  });

  it("quotes cells with commas, quotes, semicolons or line breaks", () => {
    const csv = guestsCsv(
      [guest({ name: 'Andy & "Zhea"', description: "baris 1\nbaris 2" })],
      null,
    );
    expect(lines(csv).slice(1).join("\r\n")).toContain(
      '"Andy & ""Zhea""","baris 1\nbaris 2"',
    );
  });

  it("defuses cells Excel would run as a formula", () => {
    for (const name of ["=HYPERLINK(1)", "+1", "-1", "@SUM(A1)"]) {
      expect(lines(guestsCsv([guest({ name })], null))[1]).toContain(
        `,'${name},`,
      );
    }
  });

  it("keeps only one group's guests when asked", () => {
    const csv = guestsCsv(
      [
        guest({ name: "Andi", groupName: "Keluarga" }),
        guest({ name: "Budi", groupName: "Teman" }),
        guest({ name: "Citra" }),
      ],
      "Keluarga",
    );
    expect(lines(csv)).toHaveLength(2);
    expect(lines(csv)[1]).toContain("Andi");
  });
});
