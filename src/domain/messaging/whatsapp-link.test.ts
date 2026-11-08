import { describe, expect, it } from "vitest";
import { buildWhatsAppChatUrl, InvalidPhoneNumberError } from "./whatsapp-link";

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
