import { describe, expect, it, vi } from "vitest";
import type { Profile } from "@/domain/account/profile";
import type {
  ManagedInvitation,
  ManagedInvitationRepository,
} from "./guest-repository";
import type { WishRepository } from "./wish-repository";
import { WishService } from "./wish-service";

const owner: Profile = {
  id: "owner-1",
  email: "owner@example.com",
  fullName: "Owner",
  role: "customer",
};
const stranger: Profile = { ...owner, id: "other-1" };

const invitation: ManagedInvitation = {
  id: "inv-1",
  slug: "andi-ani",
  linkMode: "per_guest",
  ownerId: owner.id,
  publishedAt: null,
  shareMessage: null,
  featureKeys: [],
};
const WISH_ID = "6f1c1d4e-3a52-4d0a-9d55-0f7e7b0c1a01";

function setup() {
  const invitations: ManagedInvitationRepository = {
    findById: async (id) => (id === invitation.id ? invitation : null),
    updateShareMessage: vi.fn(async () => undefined),
  };
  const wishes: WishRepository = {
    list: vi.fn(async () => [
      {
        id: WISH_ID,
        guestName: "Budi",
        message: "Selamat",
        createdAt: "2026-10-30T10:00:00Z",
        published: false,
      },
    ]),
    isModerated: vi.fn(async () => true),
    setModerated: vi.fn(async () => undefined),
    apply: vi.fn(async (_id, _action, ids) => ids.length),
  };
  return { service: new WishService(invitations, wishes), wishes };
}

describe("WishService", () => {
  it("shows the owner their wishes and whether they are reviewed first", async () => {
    const { service } = setup();
    const book = await service.getWishBook(owner, invitation.id);
    expect(book).toMatchObject({ moderated: true });
    expect(book?.wishes).toHaveLength(1);
    expect(await service.getWishBook(stranger, invitation.id)).toBeNull();
  });

  it("shows or deletes the chosen wishes, once each", async () => {
    const { service, wishes } = setup();
    expect(
      await service.moderate(owner, invitation.id, {
        action: "publish",
        ids: [WISH_ID, WISH_ID],
      }),
    ).toEqual({ kind: "done", action: "publish", count: 1 });
    expect(wishes.apply).toHaveBeenCalledWith(invitation.id, "publish", [
      WISH_ID,
    ]);
  });

  it("rejects an empty choice and other people's invitations", async () => {
    const { service, wishes } = setup();
    expect(
      await service.moderate(owner, invitation.id, {
        action: "delete",
        ids: [],
      }),
    ).toEqual({ kind: "invalid", message: "Pilih ucapan terlebih dahulu." });
    expect(
      await service.moderate(stranger, invitation.id, {
        action: "delete",
        ids: [WISH_ID],
      }),
    ).toEqual({ kind: "not_found" });
    expect(await service.setModerated(stranger, invitation.id, true)).toBe(
      false,
    );
    expect(wishes.apply).not.toHaveBeenCalled();
    expect(wishes.setModerated).not.toHaveBeenCalled();
  });
});
