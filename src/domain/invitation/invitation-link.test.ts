import { describe, expect, it } from "vitest";
import {
  buildGuestInvitationPath,
  buildInvitationPath,
  isValidAccessToken,
  MissingGuestTokenError,
  opensWithoutGuestToken,
  parseLinkGuestName,
} from "./invitation-link";

const TOKEN = "AbCdEfGhIjKlMnOpQr-_12";

describe("buildInvitationPath", () => {
  it("uses one shared link for public (Basic) invitations", () => {
    expect(buildInvitationPath("andi-ani", "public")).toBe("/u/andi-ani");
  });

  it("ignores a guest token for public invitations", () => {
    expect(buildInvitationPath("andi-ani", "public", TOKEN)).toBe(
      "/u/andi-ani",
    );
  });

  it("builds a unique link per guest for per-guest invitations", () => {
    expect(buildInvitationPath("andi-ani", "per_guest", TOKEN)).toBe(
      `/u/andi-ani/${TOKEN}`,
    );
  });

  it("refuses to build a per-guest link without a token", () => {
    expect(() => buildInvitationPath("andi-ani", "per_guest")).toThrow(
      MissingGuestTokenError,
    );
  });
});

describe("opensWithoutGuestToken", () => {
  it("only allows token-less access for public invitations", () => {
    expect(opensWithoutGuestToken("public")).toBe(true);
    expect(opensWithoutGuestToken("per_guest")).toBe(false);
  });
});

describe("isValidAccessToken", () => {
  it.each([
    [TOKEN, true],
    ["too-short", false],
    [`${TOKEN}x`, false],
    ["AbCdEfGhIjKlMnOpQr+/12", false],
  ])("%s -> %s", (token, expected) => {
    expect(isValidAccessToken(token)).toBe(expected);
  });
});

describe("buildGuestInvitationPath", () => {
  const guest = { name: "Bapak Hendra & Ibu", accessToken: TOKEN };

  it("puts the name on the shared link for Basic invitations", () => {
    expect(buildGuestInvitationPath("andi-ani", "public", guest)).toBe(
      "/u/andi-ani?to=Bapak%20Hendra%20%26%20Ibu",
    );
  });

  it("uses the personal link otherwise", () => {
    expect(buildGuestInvitationPath("andi-ani", "per_guest", guest)).toBe(
      `/u/andi-ani/${TOKEN}`,
    );
  });
});

describe("parseLinkGuestName", () => {
  it("tidies whitespace and caps the length", () => {
    expect(parseLinkGuestName("  Bapak   Hendra ")).toBe("Bapak Hendra");
    expect(parseLinkGuestName("x".repeat(100))).toHaveLength(60);
  });

  it("returns null when there is no name", () => {
    expect(parseLinkGuestName(null)).toBeNull();
    expect(parseLinkGuestName("   ")).toBeNull();
  });
});
