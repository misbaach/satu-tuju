import { describe, expect, it } from "vitest";
import {
  BUILTIN_TEMPLATES,
  MESSAGE_LIMITS,
  type MessageValues,
  mainEventOf,
  messageProblems,
  renderMessage,
  scheduleDueAt,
  scheduleLabel,
} from "./message-template";

const values: MessageValues = {
  judul: "Undangan Pernikahan",
  nama: "Budi",
  nama_kedua_mempelai: "Andi & Ani",
  tanggal: "Sabtu, 12 Desember 2026",
  jam: "08:00 – selesai WIB",
  lokasi: "Masjid Raya",
  link_undangan: "https://contoh.id/u/andi-ani/abc",
};

describe("renderMessage", () => {
  it("fills the variables, with or without spaces, and the older placeholders", () => {
    expect(
      renderMessage(
        "{{judul}}\nHai {{ nama }} — [nama]\n{{link_undangan}} [link-undangan]",
        values,
      ),
    ).toBe(
      "Undangan Pernikahan\nHai Budi — Budi\nhttps://contoh.id/u/andi-ani/abc https://contoh.id/u/andi-ani/abc",
    );
  });

  it("leaves unknown variables as they are", () => {
    expect(renderMessage("{{kode}}", values)).toBe("{{kode}}");
  });
});

describe("messageProblems", () => {
  it("accepts every built-in template", () => {
    for (const template of BUILTIN_TEMPLATES) {
      expect(messageProblems(template.body), template.key).toEqual([]);
    }
  });

  it("checks WhatsApp's limits and unknown variables", () => {
    expect(messageProblems("")).toEqual(["Konten wajib diisi."]);
    expect(messageProblems("a".repeat(MESSAGE_LIMITS.chars + 1))).toEqual([
      "Maksimal 512 karakter.",
    ]);
    expect(messageProblems(Array(11).fill("x").join("\n"))).toEqual([
      "Maksimal 10 baris (termasuk baris kosong).",
    ]);
    expect(messageProblems("Hai {{kode}} {{kode}}")).toEqual([
      "Variabel tidak dikenal: {{kode}}.",
    ]);
  });
});

describe("schedules", () => {
  const event = { date: "2026-12-12", timeZone: "WITA" as const };

  it("counts days before the event for reminders and after it for thanks", () => {
    expect(scheduleDueAt(event, "reminder", 3, "20:45")?.toISOString()).toBe(
      "2026-12-09T12:45:00.000Z",
    );
    expect(
      scheduleDueAt(event, "thank_you", 1, "10:00:00")?.toISOString(),
    ).toBe("2026-12-13T02:00:00.000Z");
    expect(scheduleDueAt(undefined, "reminder", 3, "20:45")).toBeNull();
  });

  it("labels the schedule like H-3 | 20:45", () => {
    expect(scheduleLabel("reminder", 3, "20:45:00")).toBe("H-3 | 20:45");
    expect(scheduleLabel("thank_you", 1, "10:00")).toBe("H+1 | 10:00");
  });

  it("uses the main public event", () => {
    const base = {
      startTime: "08:00",
      endTime: "",
      timeZone: "WIB" as const,
      venue: "-",
    };
    const events = [
      {
        ...base,
        title: "Lamaran",
        date: "2026-11-01",
        main: true,
        private: true,
      },
      {
        ...base,
        title: "Akad",
        date: "2026-12-12",
        main: false,
        private: false,
      },
      {
        ...base,
        title: "Resepsi",
        date: "2026-12-12",
        main: true,
        private: false,
      },
    ];
    expect(mainEventOf(events)?.title).toBe("Resepsi");
  });
});
