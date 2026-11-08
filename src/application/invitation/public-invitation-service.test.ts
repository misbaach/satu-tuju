import { describe, expect, it, vi } from "vitest";
import type {
  PublicInvitationRepository,
  PublishedInvitationRecord,
  WishSubmission,
} from "./public-invitation-repository";
import { PublicInvitationService } from "./public-invitation-service";

const VALID_TOKEN = "AbCdEfGhIjKlMnOpQr-_12";

const record: PublishedInvitationRecord = {
  id: "inv-1",
  slug: "andi-ani",
  linkMode: "per_guest",
  countdownEnabled: false,
  publishedLayout: {
    content: [
      { type: "cover", props: { id: "c1", title: "Andi & Ani" } },
      {
        type: "countdown",
        props: { id: "cd1", target: "2026-12-12T09:00:00+07:00" },
      },
      { type: "unknown-widget", props: { id: "u1" } },
    ],
  },
  musicPath: null,
  activeUntil: null,
};

const GUEST = { name: "Budi", rsvp: null, eventTitles: null };

function createRepository(
  overrides: Partial<PublicInvitationRepository> = {},
): PublicInvitationRepository {
  return {
    findPublishedBySlug: vi.fn(async () => record),
    findGuest: vi.fn(async () => GUEST),
    recordGuestOpen: vi.fn(async () => undefined),
    listWishes: vi.fn(async () => []),
    submitRsvp: vi.fn(async () => true),
    submitWish: vi.fn(async (): Promise<WishSubmission> => "saved"),
    submitSharedRsvp: vi.fn(async () => "saved" as const),
    submitSharedWish: vi.fn(async (): Promise<WishSubmission> => "saved"),
    ...overrides,
  };
}

describe("PublicInvitationService.getPublishedInvitation", () => {
  it("returns null when the invitation is not published", async () => {
    const service = new PublicInvitationService(
      createRepository({ findPublishedBySlug: async () => null }),
    );
    expect(await service.getPublishedInvitation("tidak-ada")).toBeNull();
  });

  it("drops blocks the package does not include and reports unknown ones", async () => {
    const service = new PublicInvitationService(createRepository());
    const invitation = await service.getPublishedInvitation("andi-ani");

    expect(invitation?.blocks.map((block) => block.type)).toEqual(["cover"]);
    expect(invitation?.issues).toEqual([
      { kind: "unknown_type", index: 2, type: "unknown-widget" },
    ]);
  });
});

describe("PublicInvitationService.getGuest", () => {
  it("looks up a well-formed token", async () => {
    const repository = createRepository();
    const service = new PublicInvitationService(repository);

    expect(await service.getGuest("andi-ani", VALID_TOKEN)).toEqual(GUEST);
    expect(repository.findGuest).toHaveBeenCalledWith("andi-ani", VALID_TOKEN);
  });

  it("rejects malformed tokens without querying", async () => {
    const repository = createRepository();
    const service = new PublicInvitationService(repository);

    expect(await service.getGuest("andi-ani", "../../etc")).toBeNull();
    expect(repository.findGuest).not.toHaveBeenCalled();
  });
});

describe("PublicInvitationService guest responses", () => {
  it("records a valid RSVP", async () => {
    const repository = createRepository();
    const service = new PublicInvitationService(repository);

    expect(
      await service.submitRsvp(VALID_TOKEN, { status: "attending", pax: "2" }),
    ).toEqual({ kind: "saved" });
    expect(repository.submitRsvp).toHaveBeenCalledWith(VALID_TOKEN, {
      status: "attending",
      pax: 2,
      events: [],
    });
  });

  it("explains an invalid answer without writing", async () => {
    const repository = createRepository();
    const service = new PublicInvitationService(repository);

    const outcome = await service.submitWish(VALID_TOKEN, { message: " " });
    expect(outcome.kind).toBe("rejected");
    expect(repository.submitWish).not.toHaveBeenCalled();
  });

  it("tells the guest when the wish limit is reached", async () => {
    const service = new PublicInvitationService(
      createRepository({ submitWish: async () => "limit_reached" }),
    );
    const outcome = await service.submitWish(VALID_TOKEN, { message: "Hi" });
    expect(outcome).toMatchObject({ kind: "rejected" });
  });

  it("says when a wish waits for the couple's review", async () => {
    const service = new PublicInvitationService(
      createRepository({ submitWish: async () => "pending" }),
    );
    expect(await service.submitWish(VALID_TOKEN, { message: "Hi" })).toEqual({
      kind: "saved",
      awaitingReview: true,
    });
  });

  it("refuses links that are not personal invitations", async () => {
    const service = new PublicInvitationService(
      createRepository({ submitRsvp: async () => false }),
    );
    expect(
      await service.submitRsvp(VALID_TOKEN, { status: "not_attending" }),
    ).toMatchObject({ kind: "rejected" });
  });
});

describe("PublicInvitationService masa aktif", () => {
  it("knows when the invitation has ended", async () => {
    const service = new PublicInvitationService(
      createRepository({
        findPublishedBySlug: async () => ({
          ...record,
          activeUntil: "2027-02-01T03:00:00Z",
        }),
      }),
    );
    expect(
      (
        await service.getPublishedInvitation(
          "andi-ani",
          new Date("2027-01-31T00:00:00Z"),
        )
      )?.expired,
    ).toBe(false);
    expect(
      (
        await service.getPublishedInvitation(
          "andi-ani",
          new Date("2027-02-01T03:00:00Z"),
        )
      )?.expired,
    ).toBe(true);
  });
});

describe("PublicInvitationService shared link", () => {
  it("records an RSVP under the name the guest typed", async () => {
    const repository = createRepository();
    const service = new PublicInvitationService(repository);
    expect(
      await service.submitSharedRsvp("andi-ani", {
        name: "  Budi   Santoso ",
        status: "attending",
        pax: "2",
        events: [],
      }),
    ).toEqual({ kind: "saved" });
    expect(repository.submitSharedRsvp).toHaveBeenCalledWith(
      "andi-ani",
      "Budi Santoso",
      { status: "attending", pax: 2, events: [] },
    );
  });

  it("asks for a name first", async () => {
    const repository = createRepository();
    const service = new PublicInvitationService(repository);
    expect(
      await service.submitSharedWish("andi-ani", { name: " ", message: "Hai" }),
    ).toEqual({ kind: "rejected", message: "Tulis namamu terlebih dahulu." });
    expect(repository.submitSharedWish).not.toHaveBeenCalled();
  });

  it("says when the invitation no longer takes answers", async () => {
    const service = new PublicInvitationService(
      createRepository({ submitSharedRsvp: async () => "not_found" }),
    );
    expect(
      await service.submitSharedRsvp("andi-ani", {
        name: "Budi",
        status: "not_attending",
      }),
    ).toEqual({
      kind: "rejected",
      message: "Undangan ini sudah tidak menerima jawaban.",
    });
  });
});
