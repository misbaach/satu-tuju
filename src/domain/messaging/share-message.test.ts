import { describe, expect, it } from "vitest";
import { DEFAULT_SHARE_MESSAGE } from "./message-template";
import { hasInvitationLink, LINK_PLACEHOLDER } from "./share-message";
import { shareMessageSchema } from "./share-message-input";

describe("hasInvitationLink", () => {
  it("accepts the current and the older placeholder", () => {
    expect(hasInvitationLink(`Halo {{nama}}, {{link_undangan}}`)).toBe(true);
    expect(hasInvitationLink(`Halo ${LINK_PLACEHOLDER}`)).toBe(true);
    expect(hasInvitationLink("Halo {{nama}}")).toBe(false);
  });
});

describe("DEFAULT_SHARE_MESSAGE", () => {
  it("is a ready-to-send invitation template", () => {
    expect(DEFAULT_SHARE_MESSAGE).toContain("{{link_undangan}}");
    expect(shareMessageSchema.safeParse(DEFAULT_SHARE_MESSAGE).success).toBe(
      true,
    );
  });
});

describe("shareMessageSchema", () => {
  it("stores line breaks the way they are shown", () => {
    expect(shareMessageSchema.parse("Halo\r\n[link-undangan]\r\n")).toBe(
      "Halo\n[link-undangan]",
    );
  });

  it("requires the invitation link", () => {
    expect(shareMessageSchema.safeParse("Halo [nama]").success).toBe(false);
    expect(
      shareMessageSchema.safeParse("Halo {{nama}}, {{ link_undangan }}")
        .success,
    ).toBe(true);
  });
});
