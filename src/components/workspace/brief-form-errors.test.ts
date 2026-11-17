import { describe, expect, it } from "vitest";
import {
  fieldLabel,
  fieldSection,
  hasErrorIn,
  hasErrorUnder,
} from "./brief-form-errors";

describe("fieldLabel", () => {
  it("names the person, event or account a field belongs to", () => {
    expect(fieldLabel("groom.nickname")).toBe("Mempelai pria: nama panggilan");
    expect(fieldLabel("bride.fullName")).toBe("Mempelai wanita: nama lengkap");
    expect(fieldLabel("events.1.title")).toBe("Acara 2: nama acara");
    expect(fieldLabel("giftAccounts.0.number")).toBe(
      "Rekening 1: nomor rekening",
    );
  });

  it("reads the other fields, and falls back to the path", () => {
    expect(fieldLabel("opening.buttonText")).toBe("Teks tombol pembuka");
    expect(fieldLabel("music")).toBe("Lagu");
    expect(fieldLabel("cover.topText")).toBe("cover topText");
  });
});

describe("fieldSection", () => {
  it("links each error to the card it sits in", () => {
    expect(fieldSection("groom.fullName")).toBe("section-groom");
    expect(fieldSection("couple.title")).toBe("section-couple");
    expect(fieldSection("events")).toBe("section-events");
    expect(fieldSection("events.2.date")).toBe("section-events");
    expect(fieldSection("giftAddress")).toBe("section-gifts");
    expect(fieldSection("videos.items")).toBe("section-advanced");
    expect(fieldSection("rsvp.attendLabel")).toBe("section-advanced");
    expect(fieldSection("story")).toBe("section-other");
  });
});

describe("hasErrorUnder / hasErrorIn", () => {
  const errors = { "events.1.date": "Wajib", "videos.items": "Bukan URL" };

  it("opens the fold that holds an error", () => {
    expect(hasErrorUnder(errors, "events.1.")).toBe(true);
    expect(hasErrorUnder(errors, "events.0.")).toBe(false);
    expect(hasErrorIn(errors, "section-advanced")).toBe(true);
    expect(hasErrorIn(errors, "section-other")).toBe(false);
  });
});
