import { describe, expect, it } from "vitest";
import {
  EMPTY_BRIEF,
  EMPTY_EVENT,
  type InvitationBriefInput,
} from "./brief-limits";
import {
  buildTemplateGuestRows,
  buildTemplateRows,
  parseTemplateGuestRows,
  parseTemplateRows,
} from "./template";

function filledBrief(): InvitationBriefInput {
  const brief = structuredClone(EMPTY_BRIEF);
  brief.groom = {
    ...brief.groom,
    nickname: "Andi",
    fullName: "Andi Pratama",
    parents: "Bapak Sutrisno & Ibu Rina",
    instagram: "@andipratama",
  };
  brief.bride = {
    ...brief.bride,
    nickname: "Ani",
    fullName: "Ani Lestari",
    parents: "Bapak Ahmad & Ibu Sari",
  };
  brief.events = [
    {
      ...EMPTY_EVENT,
      title: "Akad Nikah",
      date: "2026-12-12",
      startTime: "08:00",
      endTime: "10:00",
      timeZone: "WIB",
      venue: "Gedung Serbaguna",
      address: "Jl. Melati 1",
      main: true,
    },
  ];
  brief.story = "Bertemu di kampus.";
  brief.giftAccounts = [
    { bank: "BCA", number: "1234567890", holder: "Andi Pratama" },
  ];
  brief.rsvp.maxPax = 4;
  brief.cover.title = "Andi & Ani";
  return brief;
}

describe("parseTemplateRows", () => {
  it("reads back what buildTemplateRows wrote", () => {
    const input = filledBrief();
    const parsed = parseTemplateRows(buildTemplateRows(input), EMPTY_BRIEF);

    expect(parsed.errors).toEqual([]);
    expect(parsed.input.groom.nickname).toBe("Andi");
    expect(parsed.input.groom.fullName).toBe("Andi Pratama");
    expect(parsed.input.groom.instagram).toBe("andipratama");
    expect(parsed.input.bride.nickname).toBe("Ani");
    expect(parsed.input.events).toHaveLength(1);
    expect(parsed.input.events[0]).toMatchObject({
      title: "Akad Nikah",
      date: "2026-12-12",
      startTime: "08:00",
      venue: "Gedung Serbaguna",
      main: true,
    });
    expect(parsed.input.giftAccounts).toEqual(input.giftAccounts);
    expect(parsed.input.rsvp.maxPax).toBe(4);
    expect(parsed.input.cover.title).toBe("Andi & Ani");
  });

  it("accepts an Indonesian date and sets the first event as main", () => {
    const rows = buildTemplateRows(filledBrief()).map((row) => [...row]);
    for (const row of rows) {
      if (row[0] === "Acara 1" && row[1] === "Tanggal") row[2] = "12/12/2026";
      if (row[0] === "Acara 1" && row[1] === "Acara utama") row[2] = "Tidak";
    }
    const parsed = parseTemplateRows(rows, EMPTY_BRIEF);

    expect(parsed.errors).toEqual([]);
    expect(parsed.input.events[0]?.date).toBe("2026-12-12");
    expect(parsed.input.events[0]?.main).toBe(true);
  });

  it("keeps the customer's photos that are not part of the template", () => {
    const photo = {
      path: "invitation-media/00000000-0000-0000-0000-000000000000/foto.jpg",
      width: 100,
      height: 100,
    };
    const base = { ...filledBrief(), photos: [photo] };
    const parsed = parseTemplateRows(buildTemplateRows(base), base);

    expect(parsed.input.photos).toEqual([photo]);
  });

  it("explains what is missing instead of importing an incomplete file", () => {
    const parsed = parseTemplateRows(
      buildTemplateRows(EMPTY_BRIEF),
      EMPTY_BRIEF,
    );

    expect(parsed.errors.length).toBeGreaterThan(0);
    expect(parsed.errors.join(" ")).toContain("Mempelai pria");
    expect(parsed.errors.join(" ")).toContain("Acara 1");
  });

  it("rejects a file without the data sheet", () => {
    const parsed = parseTemplateRows([["Nama", "No HP"]], EMPTY_BRIEF);

    expect(parsed.errors[0]).toContain("Sheet Data Undangan");
  });
});

describe("parseTemplateGuestRows", () => {
  it("reads the guest sheet with the existing importer", () => {
    const rows = [
      ...buildTemplateGuestRows(),
      ["B1", "Budi", "Teman kerja", "Regular", "", "081234567890", "Kantor"],
    ];
    const parsed = parseTemplateGuestRows(rows);

    expect(parsed.issues).toEqual([]);
    expect(parsed.guests).toHaveLength(1);
    expect(parsed.guests[0]).toMatchObject({
      name: "Budi",
      phoneNumber: "6281234567890",
      groupName: "Kantor",
    });
  });
});
