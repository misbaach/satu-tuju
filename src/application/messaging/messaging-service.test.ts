import { describe, expect, it, vi } from "vitest";
import type {
  GuestRepository,
  GuestView,
  ManagedInvitation,
} from "@/application/guest/guest-repository";
import type { Profile } from "@/domain/account/profile";
import type { MessagingRepository } from "./messaging-repository";
import { MessagingService } from "./messaging-service";

const admin: Profile = {
  id: "admin-1",
  email: "admin@example.com",
  fullName: "Admin",
  role: "admin",
};
const owner: Profile = { ...admin, id: "owner-1", role: "customer" };

const invitation: ManagedInvitation = {
  id: "inv-1",
  slug: "andi-ani",
  linkMode: "per_guest",
  ownerId: owner.id,
  publishedAt: null,
  shareMessage: null,
  featureKeys: ["smart_reminder"],
};

const ATTENDING = "6f1c1d4e-3a52-4d0a-9d55-0f7e7b0c1a01";
const SENT = "6f1c1d4e-3a52-4d0a-9d55-0f7e7b0c1a02";
const NOT_COMING = "6f1c1d4e-3a52-4d0a-9d55-0f7e7b0c1a03";

function guest(id: string, status: "attending" | "not_attending"): GuestView {
  return {
    id,
    name: id,
    phoneNumber: null,
    groupName: null,
    email: null,
    description: null,
    category: "regular",
    sortCode: null,
    eventTitles: null,
    invitationSentAt: null,
    openCount: 1,
    lastOpenedAt: null,
    accessToken: "x",
    rsvp: { status, pax: status === "attending" ? 1 : null, events: [] },
    createdAt: "2026-10-30T00:00:00Z",
  };
}

function setup(target: ManagedInvitation = invitation) {
  const messaging: MessagingRepository = {
    listTemplates: vi.fn(async () => [
      {
        id: "7f1c1d4e-3a52-4d0a-9d55-0f7e7b0c1a09",
        kind: "reminder" as const,
        title: "Pengingat",
        body: "Hai {{nama}}",
        updatedAt: "2026-10-30T00:00:00Z",
        editCount: 0,
      },
    ]),
    createTemplate: vi.fn(async () => undefined),
    updateTemplate: vi.fn(async () => true),
    deleteTemplate: vi.fn(async () => true),
    listSchedules: vi.fn(async () => [
      {
        guestId: SENT,
        kind: "reminder" as const,
        offsetDays: 3,
        sendTime: "20:00",
        templateKey: "builtin:reminder-formal",
        sentAt: "2026-10-29T00:00:00Z",
      },
    ]),
    saveSchedules: vi.fn(async (_id, _kind, ids) => ids.length),
    deleteSchedules: vi.fn(async (_id, _kind, ids) => ids.length),
    markSent: vi.fn(async () => true),
  };
  const guests = {
    listAll: vi.fn(async () => [
      guest(ATTENDING, "attending"),
      guest(SENT, "attending"),
      guest(NOT_COMING, "not_attending"),
    ]),
  } as unknown as GuestRepository;
  const service = new MessagingService(
    {
      findById: async (id) => (id === target.id ? target : null),
      updateShareMessage: vi.fn(),
    },
    guests,
    messaging,
  );
  return { service, messaging };
}

describe("MessagingService templates", () => {
  it("checks the WhatsApp limits before saving", async () => {
    const { service, messaging } = setup();
    expect(
      await service.saveTemplate(admin, invitation.id, null, {
        kind: "reminder",
        title: "Pengingat",
        body: "Hai {{kode}}",
      }),
    ).toEqual({
      kind: "invalid",
      message: "Periksa isian yang ditandai.",
      fieldErrors: { body: "Variabel tidak dikenal: {{kode}}." },
    });
    expect(
      await service.saveTemplate(admin, invitation.id, null, {
        kind: "reminder",
        title: " Pengingat ",
        body: "Hai {{nama}}\r\n",
      }),
    ).toEqual({ kind: "saved", count: 1 });
    expect(messaging.createTemplate).toHaveBeenCalledWith(invitation.id, {
      kind: "reminder",
      title: "Pengingat",
      body: "Hai {{nama}}",
    });
  });

  it("is for the team only", async () => {
    const { service } = setup();
    expect(await service.listTemplates(owner, invitation.id)).toBeNull();
  });
});

describe("MessagingService schedules", () => {
  it("keeps smart reminders to the Pro package", async () => {
    const medium = { ...invitation, featureKeys: ["wa_blast", "guest_entry"] };
    const { service, messaging } = setup(medium);
    expect(
      await service.schedule(admin, medium.id, {
        kind: "reminder",
        all: true,
        offsetDays: "3",
        sendTime: "20:45",
        templateKey: "builtin:reminder-english",
      }),
    ).toEqual({
      kind: "invalid",
      message: "Smart reminder hanya untuk paket Pro.",
    });
    expect(messaging.saveSchedules).not.toHaveBeenCalled();
  });

  it("schedules every attending guest not sent to yet", async () => {
    const { service, messaging } = setup();
    expect(
      await service.schedule(admin, invitation.id, {
        kind: "reminder",
        all: true,
        offsetDays: "3",
        sendTime: "20:45",
        templateKey: "builtin:reminder-english",
      }),
    ).toEqual({ kind: "saved", count: 1 });
    expect(messaging.saveSchedules).toHaveBeenCalledWith(
      invitation.id,
      "reminder",
      [ATTENDING],
      {
        offsetDays: 3,
        sendTime: "20:45",
        templateKey: "builtin:reminder-english",
      },
    );
  });

  it("only accepts a template of the same kind", async () => {
    const { service } = setup();
    expect(
      await service.schedule(admin, invitation.id, {
        kind: "reminder",
        all: true,
        offsetDays: 1,
        sendTime: "08:00",
        templateKey: "builtin:thank-you-formal",
      }),
    ).toEqual({ kind: "invalid", message: "Pilih template yang tersedia." });
  });

  it("says when nobody can be scheduled", async () => {
    const { service } = setup();
    expect(
      await service.schedule(admin, invitation.id, {
        kind: "reminder",
        all: false,
        guestIds: [SENT, NOT_COMING],
        offsetDays: 1,
        sendTime: "08:00",
        templateKey: "7f1c1d4e-3a52-4d0a-9d55-0f7e7b0c1a09",
      }),
    ).toEqual({
      kind: "invalid",
      message: "Tidak ada tamu yang bisa dijadwalkan.",
    });
  });
});
