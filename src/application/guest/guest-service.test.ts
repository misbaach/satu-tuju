import { describe, expect, it, vi } from "vitest";
import type { Profile } from "@/domain/account/profile";
import { DEFAULT_GROUP_RSVP } from "@/domain/guest/group-rsvp";
import { toGuestSearch } from "./guest-input";
import type {
  GuestRepository,
  ManagedInvitation,
  ManagedInvitationRepository,
} from "./guest-repository";
import { DUPLICATE_PHONE_MESSAGE, GuestService } from "./guest-service";

const owner: Profile = {
  id: "owner-1",
  email: "owner@example.com",
  fullName: "Owner",
  role: "customer",
};
const admin: Profile = { ...owner, id: "admin-1", role: "admin" };

const invitation: ManagedInvitation = {
  id: "inv-1",
  slug: "andi-ani",
  linkMode: "per_guest",
  ownerId: owner.id,
  publishedAt: null,
  shareMessage: null,
  featureKeys: [],
};

function setup(
  existingPhones: Record<string, string> = {},
  existingNames: readonly string[] = [],
  target: ManagedInvitation = invitation,
) {
  const invitations: ManagedInvitationRepository = {
    findById: async (id) => (id === target.id ? target : null),
    updateShareMessage: vi.fn(async () => undefined),
  };
  const guests: GuestRepository = {
    list: vi.fn(async () => ({ guests: [], total: 0 })),
    listGroups: vi.fn(async () => []),
    listPhoneNumbers: async () => new Map(Object.entries(existingPhones)),
    listNames: async () => new Set(existingNames),
    insertMany: vi.fn(async () => undefined),
    update: vi.fn(async () => true),
    delete: vi.fn(async () => true),
    listAll: vi.fn(async () => []),
    countSent: vi.fn(async () => 0),
    countAll: vi.fn(async () => 0),
    countByStatus: vi.fn(async () => ({
      new: 0,
      sent: 0,
      opened: 0,
      attending: 0,
      not_attending: 0,
    })),
    updateMany: vi.fn(async (_id, ids) => ids.length),
    setRsvp: vi.fn(async () => true),
    setEvents: vi.fn(async () => true),
    deleteMany: vi.fn(async (_id, ids) => ids.length),
    markInvitationsSent: vi.fn(async (_id, ids) => ids.length),
    createGroup: vi.fn(async () => "saved" as const),
    updateGroup: vi.fn(async () => "saved" as const),
    deleteGroup: vi.fn(async () => true),
  };
  return {
    guests,
    invitations,
    service: new GuestService(invitations, guests),
  };
}

describe("GuestService.addGuest", () => {
  it("saves a guest with a normalised phone and group", async () => {
    const { service, guests } = setup();
    const outcome = await service.addGuest(admin, invitation.id, {
      name: "  Budi   Santoso ",
      phoneNumber: "0812-1111-2222",
      groupName: " Teman  Kerja ",
    });

    expect(outcome).toEqual({ kind: "saved" });
    expect(guests.insertMany).toHaveBeenCalledWith(invitation.id, [
      {
        name: "Budi Santoso",
        phoneNumber: "6281211112222",
        groupName: "Teman Kerja",
        email: null,
        description: null,
        category: "regular",
        sortCode: null,
      },
    ]);
  });

  it("accepts a guest without phone or group", async () => {
    const { service } = setup();
    expect(
      await service.addGuest(admin, invitation.id, {
        name: "Pak RT",
        phoneNumber: "",
        groupName: "",
      }),
    ).toEqual({ kind: "saved" });
  });

  it("rejects an invalid phone number", async () => {
    const { service } = setup();
    const outcome = await service.addGuest(admin, invitation.id, {
      name: "Budi",
      phoneNumber: "12345",
      groupName: "",
    });
    expect(outcome).toHaveProperty("fieldErrors.phoneNumber");
  });

  it("rejects a phone number another guest already has", async () => {
    const { service, guests } = setup({ "6281211112222": "guest-9" });
    const outcome = await service.addGuest(admin, invitation.id, {
      name: "Bu Budi",
      phoneNumber: "+62 812 1111 2222",
      groupName: "",
    });
    expect(outcome).toEqual({
      kind: "invalid",
      fieldErrors: { phoneNumber: DUPLICATE_PHONE_MESSAGE },
    });
    expect(guests.insertMany).not.toHaveBeenCalled();
  });

  it("leaves guests to the team, even on the customer's own invitation", async () => {
    const { service } = setup();
    expect(
      await service.addGuest(owner, invitation.id, {
        name: "X",
        phoneNumber: "",
        groupName: "",
      }),
    ).toEqual({ kind: "not_found" });
  });

  it("lets admins tidy any guest list", async () => {
    const { service } = setup();
    expect(
      await service.addGuest(admin, invitation.id, {
        name: "X",
        phoneNumber: "",
        groupName: "",
      }),
    ).toEqual({ kind: "saved" });
  });
});

describe("GuestService.updateGuest", () => {
  it("allows a guest to keep their own phone number", async () => {
    const { service } = setup({ "6281211112222": "guest-1" });
    expect(
      await service.updateGuest(admin, invitation.id, "guest-1", {
        name: "Budi S.",
        phoneNumber: "081211112222",
        groupName: "",
      }),
    ).toEqual({ kind: "saved" });
  });
});

describe("toGuestSearch", () => {
  it.each([
    [undefined, null],
    ["   ", null],
    ["Budi", { text: "Budi", phoneDigits: null }],
    ["0812 3456", { text: "0812 3456", phoneDigits: "628123456" }],
    ["a,b(c)%_*", { text: "a b c", phoneDigits: null }],
  ])("%j -> %j", (raw, expected) => {
    expect(toGuestSearch(raw)).toEqual(expected);
  });
});

describe("GuestService.saveShareMessage", () => {
  it("saves a template that carries the invitation link", async () => {
    const { service, invitations } = setup();
    const message = "Halo [nama], ini undangan kami: [link-undangan]";
    expect(
      await service.saveShareMessage(admin, invitation.id, `  ${message} `),
    ).toEqual({ kind: "saved" });
    expect(invitations.updateShareMessage).toHaveBeenCalledWith(
      invitation.id,
      message,
    );
  });

  it("refuses a template without the link", async () => {
    const { service, invitations } = setup();
    const outcome = await service.saveShareMessage(
      admin,
      invitation.id,
      "Halo",
    );
    expect(outcome.kind).toBe("invalid");
    expect(invitations.updateShareMessage).not.toHaveBeenCalled();
  });

  it("does not let customers change it", async () => {
    const { service } = setup();
    expect(
      await service.saveShareMessage(
        owner,
        invitation.id,
        "Halo [link-undangan]",
      ),
    ).toEqual({ kind: "not_found" });
  });
});

const GUEST_A = "6f1c1d4e-3a52-4d0a-9d55-0f7e7b0c1a01";
const GUEST_B = "6f1c1d4e-3a52-4d0a-9d55-0f7e7b0c1a02";

describe("GuestService guest details", () => {
  it("saves email, description, category and order number", async () => {
    const { service, guests } = setup();
    expect(
      await service.addGuest(admin, invitation.id, {
        name: "Laila",
        phoneNumber: "",
        groupName: "",
        email: " Laila@Gmail.com ",
        description: "Teman SMA",
        category: "vvip",
        sortCode: "B1",
      }),
    ).toEqual({ kind: "saved" });
    expect(guests.insertMany).toHaveBeenCalledWith(invitation.id, [
      expect.objectContaining({
        email: "laila@gmail.com",
        description: "Teman SMA",
        category: "vvip",
        sortCode: "B1",
      }),
    ]);
  });

  it("rejects a bad email next to the field", async () => {
    const { service } = setup();
    expect(
      await service.addGuest(admin, invitation.id, {
        name: "Laila",
        phoneNumber: "",
        groupName: "",
        email: "laila-gmail",
      }),
    ).toEqual({
      kind: "invalid",
      fieldErrors: { email: "Email tidak valid. Contoh: nama@gmail.com." },
    });
  });

  it("records an RSVP; the head count only counts when attending", async () => {
    const { service, guests } = setup();
    await service.saveGuestRsvp(admin, invitation.id, GUEST_A, {
      status: "not_attending",
      pax: "3",
      events: ["Akad"],
    });
    expect(guests.setRsvp).toHaveBeenCalledWith(invitation.id, GUEST_A, {
      status: "not_attending",
      pax: null,
      events: [],
    });
    await service.saveGuestRsvp(admin, invitation.id, GUEST_A, {
      status: "none",
    });
    expect(guests.setRsvp).toHaveBeenLastCalledWith(
      invitation.id,
      GUEST_A,
      null,
    );
  });

  it("stores the guest's own events, or none to follow the group", async () => {
    const { service, guests } = setup();
    await service.saveGuestSessions(admin, invitation.id, GUEST_A, {
      custom: true,
      titles: ["Akad", "Akad"],
    });
    expect(guests.setEvents).toHaveBeenCalledWith(invitation.id, GUEST_A, [
      "Akad",
    ]);
    await service.saveGuestSessions(admin, invitation.id, GUEST_A, {
      custom: false,
      titles: ["Akad"],
    });
    expect(guests.setEvents).toHaveBeenLastCalledWith(
      invitation.id,
      GUEST_A,
      null,
    );
  });

  it("is for the team only", async () => {
    const { service, guests } = setup();
    expect(
      await service.saveGuestRsvp(owner, invitation.id, GUEST_A, {
        status: "none",
      }),
    ).toEqual({ kind: "not_found" });
    expect(guests.setRsvp).not.toHaveBeenCalled();
  });
});

describe("GuestService bulk changes", () => {
  it("changes only what is switched on", async () => {
    const { service, guests } = setup();
    expect(
      await service.editGuests(admin, invitation.id, {
        ids: [GUEST_A, GUEST_B],
        changeGroup: false,
        groupName: "Abaikan",
        changeCategory: true,
        category: "vip",
      }),
    ).toEqual({ kind: "saved", count: 2 });
    expect(guests.updateMany).toHaveBeenCalledWith(
      invitation.id,
      [GUEST_A, GUEST_B],
      { category: "vip" },
    );
  });

  it("asks for something to change, and for a choice of guests", async () => {
    const { service } = setup();
    expect(
      await service.editGuests(admin, invitation.id, {
        ids: [GUEST_A],
        changeGroup: false,
        changeCategory: false,
      }),
    ).toEqual({
      kind: "invalid",
      message: "Nyalakan grup atau kategori yang ingin diubah.",
    });
    expect(
      await service.deleteGuests(admin, invitation.id, { ids: [] }),
    ).toEqual({ kind: "invalid", message: "Pilih tamu terlebih dahulu." });
  });
});

describe("GuestService groups", () => {
  it("creates a group and reports a name already in use", async () => {
    const { service, guests } = setup();
    expect(
      await service.saveGroup(admin, invitation.id, null, {
        name: " Keluarga  Romeo ",
        description: "",
      }),
    ).toEqual({ kind: "saved" });
    expect(guests.createGroup).toHaveBeenCalledWith(invitation.id, {
      name: "Keluarga Romeo",
      description: null,
      eventTitles: null,
      primaryEventTitle: null,
      rsvp: DEFAULT_GROUP_RSVP,
    });
    vi.mocked(guests.createGroup).mockResolvedValueOnce("duplicate");
    expect(
      await service.saveGroup(admin, invitation.id, null, { name: "Keluarga" }),
    ).toEqual({
      kind: "invalid",
      fieldErrors: { name: "Nama grup ini sudah dipakai." },
    });
  });

  it("imports spreadsheet rows into a group", async () => {
    const { service, guests } = setup();
    const outcome = await service.importGuestRows(
      admin,
      invitation.id,
      [
        ["Nomor urut", "Nama", "Kategori", "Grup"],
        ["A1", "Dila", "VVIP", ""],
        ["A2", "Fathur", "VIP", "Teman"],
      ],
      "Keluarga Romeo",
    );
    expect(outcome).toMatchObject({ kind: "imported", importedCount: 2 });
    expect(guests.insertMany).toHaveBeenCalledWith(invitation.id, [
      expect.objectContaining({
        name: "Dila",
        category: "vvip",
        sortCode: "A1",
        groupName: "Keluarga Romeo",
      }),
      expect.objectContaining({ name: "Fathur", groupName: "Teman" }),
    ]);
  });

  it("refuses rows that are not a spreadsheet", async () => {
    const { service } = setup();
    expect(
      await service.importGuestRows(admin, invitation.id, "Budi", null),
    ).toEqual({ kind: "invalid" });
  });
});

describe("GuestService on shared-link (Basic) invitations", () => {
  const basic: ManagedInvitation = { ...invitation, linkMode: "public" };

  it("lets the owner write names, one guest per line, skipping known names", async () => {
    const { service, guests } = setup({}, ["bapak andi"], basic);
    const outcome = await service.addGuestNames(owner, basic.id, {
      names: "Andi\nBudi\nbudi",
      salutation: "Bapak",
    });
    expect(outcome).toEqual({
      kind: "added",
      addedCount: 1,
      existingCount: 1,
      tooLong: [],
      invalidPhones: [],
      truncated: false,
    });
    expect(guests.insertMany).toHaveBeenCalledWith(basic.id, [
      expect.objectContaining({ name: "Bapak Budi", phoneNumber: null }),
    ]);
  });

  it("asks for at least one name", async () => {
    const { service } = setup({}, [], basic);
    expect(
      await service.addGuestNames(owner, basic.id, {
        names: " \n ",
        salutation: "",
      }),
    ).toMatchObject({ kind: "invalid" });
  });

  it("refuses an unknown sapaan", async () => {
    const { service } = setup({}, [], basic);
    expect(
      await service.addGuestNames(owner, basic.id, {
        names: "Andi",
        salutation: "Yang Mulia",
      }),
    ).toMatchObject({ kind: "invalid" });
  });

  it("lets the owner save the message, mark sent and remove guests", async () => {
    const { service, guests } = setup({}, [], basic);
    expect(
      await service.saveShareMessage(owner, basic.id, "Halo [link-undangan]"),
    ).toEqual({ kind: "saved" });
    expect(
      await service.markInvitationsSent(owner, basic.id, { ids: [GUEST_A] }),
    ).toEqual({ kind: "saved", count: 1 });
    expect(
      await service.deleteGuests(owner, basic.id, { ids: [GUEST_B] }),
    ).toEqual({ kind: "saved", count: 1 });
    expect(guests.deleteMany).toHaveBeenCalledWith(basic.id, [GUEST_B]);
  });

  it("keeps personal-link invitations with the team", async () => {
    const { service, guests } = setup();
    expect(
      await service.addGuestNames(owner, invitation.id, {
        names: "Andi",
        salutation: "",
      }),
    ).toEqual({ kind: "not_found" });
    expect(
      await service.deleteGuests(owner, invitation.id, { ids: [GUEST_A] }),
    ).toEqual({ kind: "not_found" });
    expect(guests.deleteMany).not.toHaveBeenCalled();
  });

  it("lets only the Basic owner (and the team) import an Excel guest list", async () => {
    const rows = [["Nama"], ["Andi"]];
    const basicSetup = setup({}, [], basic);
    expect(
      await basicSetup.service.importGuestRowsForOwner(
        owner,
        basic.id,
        rows,
        null,
      ),
    ).toMatchObject({ kind: "imported", importedCount: 1 });

    const personal = setup();
    expect(
      await personal.service.importGuestRowsForOwner(
        owner,
        invitation.id,
        rows,
        null,
      ),
    ).toEqual({ kind: "not_found" });
    expect(personal.guests.insertMany).not.toHaveBeenCalled();
    expect(
      await personal.service.importGuestRowsForOwner(
        admin,
        invitation.id,
        rows,
        null,
      ),
    ).toMatchObject({ kind: "imported" });
  });
});

describe("GuestService.getGuestList options", () => {
  it("skips the groups and reads the sent count in the same round trip", async () => {
    const { service, guests } = setup();
    const list = await service.getGuestList(
      admin,
      invitation.id,
      { page: 1 },
      undefined,
      { withGroups: false, withSentCount: true },
    );
    expect(guests.listGroups).not.toHaveBeenCalled();
    expect(guests.countSent).toHaveBeenCalledWith(invitation.id);
    expect(list).toMatchObject({ groups: [], sentCount: 0 });
  });

  it("reads the groups by default and leaves the count out", async () => {
    const { service, guests } = setup();
    const list = await service.getGuestList(admin, invitation.id, { page: 1 });
    expect(guests.listGroups).toHaveBeenCalled();
    expect(list).not.toHaveProperty("sentCount");
  });
});
