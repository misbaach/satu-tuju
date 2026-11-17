import { describe, expect, it } from "vitest";
import {
  buildWhatsAppChatUrl,
  InvalidPhoneNumberError,
  whatsAppUrlFor,
} from "./whatsapp-link";

describe("buildWhatsAppChatUrl", () => {
  it("builds a wa.me link with an encoded message", () => {
    expect(
      buildWhatsAppChatUrl(
        "6281234567890",
        "Halo, saya tertarik tema Klasik & ingin pesan",
      ),
    ).toBe(
      "https://wa.me/6281234567890?text=Halo%2C%20saya%20tertarik%20tema%20Klasik%20%26%20ingin%20pesan",
    );
  });

  it.each([
    "081234567890",
    "+6281234567890",
    "62 812 3456",
    "",
  ])("rejects %s", (phone) => {
    expect(() => buildWhatsAppChatUrl(phone, "Halo")).toThrow(
      InvalidPhoneNumberError,
    );
  });
});

describe("whatsAppUrlFor", () => {
  it("opens the guest's chat with the message", () => {
    expect(
      whatsAppUrlFor("6281234567890", "Halo *Apip*\nhttps://x.id/u/a?to=Apip"),
    ).toBe(
      "https://api.whatsapp.com/send?phone=6281234567890&text=Halo%20*Apip*%0Ahttps%3A%2F%2Fx.id%2Fu%2Fa%3Fto%3DApip",
    );
  });

  it("leaves the phone empty when the guest has no number", () => {
    expect(whatsAppUrlFor(null, "Halo")).toBe(
      "https://api.whatsapp.com/send?phone=&text=Halo",
    );
  });
});
