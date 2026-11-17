import { describe, expect, it } from "vitest";
import type { GuestView } from "@/application/guest/guest-repository";
import type {
  MessageTemplate,
  ScheduledMessage,
} from "@/application/messaging/messaging-repository";
import type { MessageEvent } from "@/domain/messaging/message-template";
import { scheduleRows, templatesFor } from "./schedule-rows";

function guest(id: string, name: string): GuestView {
  return {
    id,
    name,
    phoneNumber: "6281234567890",
    groupName: null,
    email: null,
    description: null,
    category: "regular",
    sortCode: `0${id}`,
    eventTitles: null,
    invitationSentAt: null,
    openCount: 0,
    lastOpenedAt: null,
    accessToken: `token-${id}`,
    rsvp: { status: "attending", pax: 2, events: [] },
    createdAt: "2026-11-01T00:00:00Z",
  };
}

function scheduled(
  guestId: string,
  fields: Partial<ScheduledMessage> = {},
): [string, ScheduledMessage] {
  return [
    guestId,
    {
      guestId,
      kind: "reminder",
      offsetDays: 3,
      sendTime: "20:45",
      templateKey: "own-1",
      sentAt: null,
      ...fields,
    },
  ];
}

const OWN: MessageTemplate = {
  id: "own-1",
  kind: "reminder",
  title: "Pengingat kami",
  body: "Halo {{nama}}, {{judul}}: {{link_undangan}}",
  updatedAt: "2026-11-01T00:00:00Z",
  editCount: 0,
};

/** Main event: 13 Dec 2026, so "H-3 20:45 WIB" is 10 Dec 2026, 13:45 UTC. */
const EVENT: MessageEvent = {
  title: "Resepsi",
  date: "2026-12-13",
  startTime: "10:00",
  endTime: "13:00",
  timeZone: "WIB",
  venue: "Gedung",
  main: true,
  private: false,
};

const BASE = {
  nama_kedua_mempelai: "Raka & Sinta",
  tanggal: "Minggu, 13 Desember 2026",
  jam: "10:00 – 13:00 WIB",
  lokasi: "Gedung",
};

const DUE_AT = Date.parse("2026-12-10T13:45:00Z");

function rowsAt(now: number, schedules: [string, ScheduledMessage][]) {
  return scheduleRows({
    kind: "reminder",
    guests: [guest("1", "Andi"), guest("2", "Budi")],
    schedules: new Map(schedules),
    templates: templatesFor("reminder", [OWN]),
    event: EVENT,
    base: BASE,
    linkFor: (one) => `https://contoh.test/u/raka?to=${one.name}`,
    now,
  });
}

/** Characterization: the schedule page's rows, as they were built inside the page. */
describe("templatesFor", () => {
  it("puts the team's own templates of the kind before the built-in ones", () => {
    const keys = templatesFor("reminder", [
      OWN,
      { ...OWN, id: "own-thanks", kind: "thank_you" },
    ]).map((template) => template.key);
    expect(keys[0]).toBe("own-1");
    expect(keys).not.toContain("own-thanks");
    expect(keys.slice(1).every((key) => key.startsWith("builtin:"))).toBe(true);
  });
});

describe("scheduleRows", () => {
  it("marks a guest without a schedule as not scheduled", () => {
    const [andi] = rowsAt(DUE_AT, []);
    expect(andi).toEqual({
      guestId: "1",
      sortCode: "01",
      name: "Andi",
      phoneNumber: "6281234567890",
      status: "none",
      label: null,
      templateTitle: null,
      at: null,
      message: null,
    });
  });

  it("is scheduled before the due moment, with label, time and message", () => {
    const [andi] = rowsAt(DUE_AT - 1, [scheduled("1")]);
    expect(andi).toEqual({
      guestId: "1",
      sortCode: "01",
      name: "Andi",
      phoneNumber: "6281234567890",
      status: "scheduled",
      label: "H-3 | 20:45",
      templateTitle: "Pengingat kami",
      at: "2026-12-10T13:45:00.000Z",
      message: "Halo Andi, Pengingat kami: https://contoh.test/u/raka?to=Andi",
    });
  });

  it("is due from the due moment on", () => {
    expect(rowsAt(DUE_AT, [scheduled("1")])[0]?.status).toBe("due");
  });

  it("is sent once sent, and shows when", () => {
    const [andi] = rowsAt(DUE_AT, [
      scheduled("1", { sentAt: "2026-12-10T14:00:00Z" }),
    ]);
    expect(andi?.status).toBe("sent");
    expect(andi?.at).toBe("2026-12-10T14:00:00Z");
  });

  it("names a deleted template and sends no message", () => {
    const [andi] = rowsAt(DUE_AT, [scheduled("1", { templateKey: "gone" })]);
    expect(andi?.templateTitle).toBe("Template terhapus");
    expect(andi?.message).toBeNull();
  });

  it("stays scheduled with no time while the event has no date", () => {
    const [andi] = scheduleRows({
      kind: "reminder",
      guests: [guest("1", "Andi")],
      schedules: new Map([scheduled("1")]),
      templates: templatesFor("reminder", [OWN]),
      event: undefined,
      base: BASE,
      linkFor: () => "",
      now: DUE_AT,
    });
    expect(andi?.status).toBe("scheduled");
    expect(andi?.at).toBeNull();
  });

  it("keeps the guests' order and judges each one on its own", () => {
    const rows = rowsAt(DUE_AT, [scheduled("2")]);
    expect(rows.map((row) => [row.name, row.status])).toEqual([
      ["Andi", "none"],
      ["Budi", "due"],
    ]);
  });
});
