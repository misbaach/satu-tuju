import { describe, expect, it, vi } from "vitest";
import type { Profile } from "@/domain/account/profile";
import { EMPTY_BRIEF } from "@/domain/invitation/brief-limits";
import type { ProductionStatus } from "@/domain/invitation/production";
import type {
  EditorInvitationRecord,
  InvitationEditorRepository,
} from "../editor/editor-ports";
import {
  type InvitationProductionRepository,
  InvitationProductionService,
  type ProductionRecord,
} from "./invitation-production-service";

const admin: Profile = {
  id: "admin",
  email: "admin@example.com",
  fullName: "Admin",
  role: "admin",
};
const customer: Profile = { ...admin, id: "customer", role: "customer" };

const INVITATION_ID = "11111111-1111-4111-8111-111111111111";

const brief = {
  ...EMPTY_BRIEF,
  groom: {
    ...EMPTY_BRIEF.groom,
    nickname: "Andi",
    fullName: "Andi Pratama",
  },
  bride: {
    ...EMPTY_BRIEF.bride,
    nickname: "Ani",
    fullName: "Ani Lestari",
  },
  events: [
    {
      ...EMPTY_BRIEF.events[0],
      title: "Akad Nikah",
      date: "2026-12-12",
      startTime: "08:00",
      venue: "Masjid Raya",
    },
  ],
};

const cover = { type: "cover", props: { id: "c1", title: "Nama & Nama" } };

function setup({
  status = "in_production" as ProductionStatus,
  includesPhotos = true,
  maxPhotos = null as number | null,
  storedBrief = null as unknown,
  draftLayout = { content: [cover] } as unknown,
  slug = "andi-ani",
  publishedAt = null as string | null,
} = {}) {
  const record: ProductionRecord = {
    id: INVITATION_ID,
    slug,
    linkMode: "per_guest",
    ownerId: customer.id,
    status,
    brief: storedBrief,
    briefSubmittedAt: storedBrief ? "2026-10-01T00:00:00Z" : null,
    revisionNote: null,
    reviewRequestedAt: null,
    approvedAt: null,
    publishedAt,
    createdAt: "2026-10-01T00:00:00Z",
    activeUntil: null,
    theme: null,
    coverTitle: null,
    order: {
      id: "order-1",
      themeCode: "klasik",
      packageName: "Premium",
      includesPhotos,
      includesAdvancedMedia: includesPhotos,
      maxPhotos,
      featureKeys: [],
      blastQuota: 200,
      customer: { fullName: "Customer", email: customer.email },
    },
  };
  const production: InvitationProductionRepository = {
    find: async (id) => (id === record.id ? record : null),
    findBySlug: async (slug) => (slug === record.slug ? record : null),
    renameSlug: vi.fn(async (_id: string, slug: string) =>
      slug === "andi-ani" ? ("taken" as const) : ("updated" as const),
    ),
    list: vi.fn(async () => ({ invitations: [record], total: 1 })),
    countByStatus: vi.fn(),
    rsvpSummary: vi.fn(),
    saveBriefAsTeam: vi.fn(async () => undefined),
  };
  const draft: EditorInvitationRecord = {
    id: INVITATION_ID,
    slug: "andi-ani",
    linkMode: "per_guest",
    ownerId: customer.id,
    status: "in_production",
    draftLayout,
    publishedLayout: null,
    publishedAt: null,
    themeId: null,
    package: {
      includesFullEditor: true,
      includesPhotos,
      includesCountdown: true,
      includesAdvancedMedia: true,
      includesLoveStory: true,
      maxPhotos: null,
      includesFullMotion: false,
      hasCustomizationAddon: false,
    },
  };
  const editor: InvitationEditorRepository = {
    findForEditor: async (id) => (id === draft.id ? draft : null),
    saveDraft: vi.fn(async () => undefined),
    applyTheme: vi.fn(async () => undefined),
    publish: vi.fn(async () => undefined),
    updateSlug: vi.fn(),
  };
  return {
    production,
    editor,
    service: new InvitationProductionService(production, editor),
  };
}

describe("saveBriefAsTeam", () => {
  it("names a new invitation's link after the couple, skipping taken names", async () => {
    const { service, production } = setup({ slug: "undangan-0a1b2c3d4e" });
    expect(await service.saveBriefAsTeam(admin, INVITATION_ID, brief)).toEqual({
      kind: "saved",
      renamed: { from: "undangan-0a1b2c3d4e", to: "andi-ani-2" },
    });
    expect(production.renameSlug).toHaveBeenCalledWith(
      INVITATION_ID,
      "andi-ani",
    );
  });

  it("keeps a link the team named, and any published link", async () => {
    for (const overrides of [
      { slug: "pilihan-tim" },
      { slug: "undangan-0a1b2c3d4e", publishedAt: "2026-11-01T00:00:00Z" },
    ]) {
      const { service, production } = setup(overrides);
      expect(
        await service.saveBriefAsTeam(admin, INVITATION_ID, brief),
      ).toEqual({
        kind: "saved",
      });
      expect(production.renameSlug).not.toHaveBeenCalled();
    }
  });

  it("stores the validated data for the team", async () => {
    const { service, production } = setup({ status: "awaiting_brief" });
    expect(await service.saveBriefAsTeam(admin, INVITATION_ID, brief)).toEqual({
      kind: "saved",
    });
    expect(production.saveBriefAsTeam).toHaveBeenCalledWith(
      INVITATION_ID,
      expect.objectContaining({
        groom: expect.objectContaining({ nickname: "Andi" }),
      }),
    );
  });

  it("is admin only", async () => {
    const { service, production } = setup();
    await expect(
      service.saveBriefAsTeam(customer, INVITATION_ID, brief),
    ).rejects.toThrow();
    expect(production.saveBriefAsTeam).not.toHaveBeenCalled();
  });

  it("points at the fields that need fixing", async () => {
    const { service, production } = setup();
    const outcome = await service.saveBriefAsTeam(admin, INVITATION_ID, {
      ...brief,
      groom: { ...brief.groom, nickname: "" },
    });
    expect(outcome).toMatchObject({
      kind: "invalid",
      fieldErrors: { "groom.nickname": expect.any(String) },
    });
    expect(production.saveBriefAsTeam).not.toHaveBeenCalled();
  });

  it("accepts only photos uploaded for this invitation, on packages with photos", async () => {
    const photo = (id: string) => ({
      path: `invitation-media/${id}/a.webp`,
      width: 800,
      height: 600,
    });
    const other = "22222222-2222-4222-8222-222222222222";
    const premium = setup();
    expect(
      (
        await premium.service.saveBriefAsTeam(admin, INVITATION_ID, {
          ...brief,
          photos: [photo(other)],
        })
      ).kind,
    ).toBe("rejected");
    const basic = setup({ includesPhotos: false });
    expect(
      await basic.service.saveBriefAsTeam(admin, INVITATION_ID, {
        ...brief,
        photos: [photo(INVITATION_ID)],
      }),
    ).toEqual({
      kind: "rejected",
      message: "Paket customer belum termasuk foto.",
    });
    // Basic: nine gallery photos.
    const nine = setup({ maxPhotos: 9 });
    expect(
      await nine.service.saveBriefAsTeam(admin, INVITATION_ID, {
        ...brief,
        photos: Array.from({ length: 10 }, () => photo(INVITATION_ID)),
      }),
    ).toEqual({
      kind: "rejected",
      message: "Paket customer maksimal 9 foto galeri.",
    });
  });

  it("lets the team correct the data after it is approved", async () => {
    const { service, production } = setup({ status: "approved" });
    expect(await service.saveBriefAsTeam(admin, INVITATION_ID, brief)).toEqual({
      kind: "saved",
    });
    expect(production.saveBriefAsTeam).toHaveBeenCalled();
  });
});

describe("applyBrief", () => {
  it("fills the draft from the customer's data", async () => {
    const { service, editor } = setup({ storedBrief: brief });
    const outcome = await service.applyBrief(admin, INVITATION_ID);
    expect(outcome).toEqual({ kind: "applied", filled: ["cover"] });
    expect(editor.saveDraft).toHaveBeenCalledWith(INVITATION_ID, {
      content: [
        {
          ...cover,
          props: {
            ...cover.props,
            title: "Andi & Ani",
            dateText: "Sabtu, 12 Desember 2026",
            bottomText: "",
          },
        },
      ],
      root: {
        props: expect.objectContaining({
          opening: "gate",
          openingScreen: expect.objectContaining({
            buttonText: "Buka Undangan",
          }),
        }),
      },
    });
  });

  it("waits for the data before filling", async () => {
    const { service } = setup({ status: "awaiting_brief" });
    expect(await service.applyBrief(admin, INVITATION_ID)).toEqual({
      kind: "rejected",
      message: "Customer belum mengirim data.",
    });
  });

  it("is admin only", async () => {
    const { service } = setup();
    await expect(service.list(customer, {})).rejects.toThrow();
    await expect(service.applyBrief(customer, INVITATION_ID)).rejects.toThrow();
  });
});
