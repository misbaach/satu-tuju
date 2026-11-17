import { describe, expect, it, vi } from "vitest";
import type { Profile } from "@/domain/account/profile";
import type { PackageEntitlementSource } from "@/domain/editor/entitlements";
import type {
  AssetStorage,
  EditorInvitationRecord,
  EditorLibraryRepository,
  InvitationEditorRepository,
} from "./editor-ports";
import { InvitationEditorService } from "./invitation-editor-service";

const owner: Profile = {
  id: "owner",
  email: "o@example.com",
  fullName: "O",
  role: "customer",
};
const admin: Profile = { ...owner, id: "admin", role: "admin" };

const BASIC: PackageEntitlementSource = {
  includesFullEditor: false,
  includesPhotos: false,
  includesCountdown: false,
  includesAdvancedMedia: false,
  includesLoveStory: false,
  maxPhotos: null,
  includesFullMotion: false,
  hasCustomizationAddon: false,
};
const PREMIUM: PackageEntitlementSource = {
  includesFullEditor: true,
  includesPhotos: true,
  includesCountdown: true,
  includesAdvancedMedia: true,
  includesLoveStory: true,
  maxPhotos: null,
  includesFullMotion: false,
  hasCustomizationAddon: false,
};

const cover = { type: "cover", props: { id: "c1", title: "Andi & Ani" } };
const countdown = {
  type: "countdown",
  props: { id: "cd1", target: "2027-01-01T09:00:00+07:00" },
};

const story = { type: "story", props: { id: "s1", chapters: [] } };
const gallery = { type: "gallery", props: { id: "g1", photos: [] } };

function setup(
  pkg: PackageEntitlementSource,
  draftLayout: unknown = { content: [cover] },
  themeId: string | null = null,
) {
  const record: EditorInvitationRecord = {
    id: "inv-1",
    slug: "undangan-abc",
    linkMode: "per_guest",
    ownerId: owner.id,
    status: "in_production",
    draftLayout,
    publishedLayout: null,
    publishedAt: null,
    themeId,
    package: pkg,
  };
  const invitations: InvitationEditorRepository = {
    findForEditor: async (id) => (id === record.id ? record : null),
    saveDraft: vi.fn(async () => undefined),
    applyTheme: vi.fn(async () => undefined),
    publish: vi.fn(async () => undefined),
    updateSlug: vi.fn(async (_id: string, slug: string) =>
      slug === "sudah-dipakai" ? ("taken" as const) : ("updated" as const),
    ),
  };
  const library: EditorLibraryRepository = {
    listComponents: async () => [
      {
        id: "row-cover",
        code: "cover",
        name: "Sampul",
        defaultProps: {},
        propsSchema: { fields: { title: { type: "text", label: "Judul" } } },
        isAdvancedMedia: false,
        availableToCustomers: true,
      },
      {
        id: "row-gallery",
        code: "gallery",
        name: "Galeri",
        defaultProps: {},
        propsSchema: { fields: {} },
        isAdvancedMedia: false,
        availableToCustomers: true,
      },
    ],
    listThemes: async () => [
      {
        id: "t1",
        code: "klasik",
        name: "Klasik",
        layoutTemplate: { content: [cover] },
      },
      {
        id: "t2",
        code: "safir",
        name: "Safir",
        layoutTemplate: { content: [cover, story, gallery] },
      },
    ],
  };
  const storage: AssetStorage = {
    uploadInvitationImage: vi.fn(
      async (id: string) => `invitation-media/${id}/x.webp`,
    ),
  };
  return {
    invitations,
    storage,
    service: new InvitationEditorService(invitations, library, storage),
  };
}

describe("getSession", () => {
  it("is for the team only", async () => {
    const { service } = setup(BASIC);
    expect(await service.getSession(owner, "inv-1")).toBeNull();
    expect(await service.getSession({ ...owner, id: "x" }, "inv-1")).toBeNull();
  });

  it("lets the team arrange freely, within what the package pays for", async () => {
    const { service } = setup(BASIC);
    const session = await service.getSession(admin, "inv-1");
    expect(session?.entitlements.canArrange).toBe(true);
    expect(session?.entitlements.photos).toBe(false);
    expect(session?.themes.map((t) => t.coverTitle)).toEqual([
      "Andi & Ani",
      "Andi & Ani",
    ]);
  });

  it("names what the package leaves out of the theme and the draft", async () => {
    const { service } = setup(BASIC, { content: [cover, gallery] }, "t2");
    const session = await service.getSession(admin, "inv-1");
    // Love Story has no library row here, so its type stands in for the name.
    expect(session?.leftOut).toEqual(["story", "Galeri"]);
    expect(session?.draftLayout).toEqual({ content: [cover] });
  });

  it("leaves nothing out when the package includes it all", async () => {
    const { service } = setup(PREMIUM, { content: [cover, story] }, "t2");
    expect((await service.getSession(admin, "inv-1"))?.leftOut).toEqual([]);
  });
});

describe("saveDraft", () => {
  it("lets the team change and rearrange content", async () => {
    const { service, invitations } = setup(BASIC);
    const edited = {
      content: [
        { type: "text", props: { id: "t9", body: "x" } },
        { ...cover, props: { ...cover.props, title: "Rama & Sinta" } },
      ],
    };
    expect(await service.saveDraft(admin, "inv-1", edited)).toEqual({
      kind: "saved",
    });
    expect(invitations.saveDraft).toHaveBeenCalledWith("inv-1", edited);
  });

  it("does not let customers change their invitation", async () => {
    const { service, invitations } = setup(PREMIUM);
    expect(
      await service.saveDraft(owner, "inv-1", { content: [cover] }),
    ).toEqual({ kind: "not_found" });
    expect(invitations.saveDraft).not.toHaveBeenCalled();
  });

  it("drops package-excluded components so the draft is never stuck", async () => {
    const { service } = setup(BASIC, { content: [cover, countdown] });
    const session = await service.getSession(admin, "inv-1");
    expect(session?.draftLayout).toEqual({ content: [cover] });
    expect(
      await service.saveDraft(admin, "inv-1", { content: [cover] }),
    ).toEqual({ kind: "saved" });
  });

  it("rejects malformed and oversized layouts", async () => {
    const { service } = setup(PREMIUM);
    expect((await service.saveDraft(admin, "inv-1", "rusak")).kind).toBe(
      "rejected",
    );
    expect(
      (
        await service.saveDraft(admin, "inv-1", {
          content: [
            { type: "text", props: { id: "t", body: "x".repeat(250_000) } },
          ],
        })
      ).kind,
    ).toBe("rejected");
  });
});

describe("startFromOrderedTheme", () => {
  it("starts an empty draft from the ordered theme", async () => {
    const { service, invitations } = setup(PREMIUM, { content: [] });
    expect(
      await service.startFromOrderedTheme(admin, "inv-1", "klasik"),
    ).toEqual({ kind: "saved" });
    expect(invitations.applyTheme).toHaveBeenCalledWith("inv-1", "t1", {
      content: [cover],
    });
  });

  it("never replaces work already in the draft", async () => {
    const { service, invitations } = setup(PREMIUM);
    await service.startFromOrderedTheme(admin, "inv-1", "klasik");
    expect(invitations.applyTheme).not.toHaveBeenCalled();
  });
});

describe("publish", () => {
  it("publishes what the editor shows, in one write that also saves the draft", async () => {
    const { service, invitations } = setup(PREMIUM);
    const layout = {
      content: [cover, { ...countdown, type: "countdown~row-2" }],
    };
    expect(await service.publish(admin, "inv-1", layout)).toEqual({
      kind: "published",
      id: "inv-1",
      slug: "undangan-abc",
    });
    expect(invitations.publish).toHaveBeenCalledWith("inv-1", {
      content: [cover, countdown],
    });
    expect(invitations.saveDraft).not.toHaveBeenCalled();
  });

  it("refuses features the package does not include", async () => {
    const { service, invitations } = setup(BASIC);
    const outcome = await service.publish(admin, "inv-1", {
      content: [cover, countdown],
    });
    expect(outcome).toEqual({
      kind: "rejected",
      message: expect.stringContaining("hitung mundur"),
    });
    expect(invitations.publish).not.toHaveBeenCalled();
  });

  it("refuses incomplete components and empty layouts", async () => {
    const { service } = setup(PREMIUM);
    expect(
      (
        await service.publish(admin, "inv-1", {
          content: [{ type: "cover", props: { id: "c1", title: "" } }],
        })
      ).kind,
    ).toBe("rejected");
    expect(await service.publish(admin, "inv-1", {})).toEqual({
      kind: "rejected",
      message: "Undangan masih kosong.",
    });
  });

  it("is not for customers", async () => {
    const { service, invitations } = setup(PREMIUM);
    expect(await service.publish(owner, "inv-1", { content: [cover] })).toEqual(
      { kind: "not_found" },
    );
    expect(invitations.publish).not.toHaveBeenCalled();
  });
});

describe("changeSlug", () => {
  it("normalises the requested link name", async () => {
    const { service, invitations } = setup(BASIC);
    expect(await service.changeSlug(owner, "inv-1", "Andi & Ani")).toEqual({
      kind: "updated",
      id: "inv-1",
      previousSlug: "undangan-abc",
      slug: "andi-ani",
    });
    expect(invitations.updateSlug).toHaveBeenCalledWith("inv-1", "andi-ani");
  });

  it("reports a taken or invalid slug", async () => {
    const { service } = setup(BASIC);
    expect(
      (await service.changeSlug(owner, "inv-1", "sudah-dipakai")).kind,
    ).toBe("rejected");
    expect((await service.changeSlug(owner, "inv-1", "!!")).kind).toBe(
      "rejected",
    );
  });
});

describe("uploadImage", () => {
  const upload = {
    bytes: new Uint8Array(1000),
    contentType: "image/webp",
    width: 1200,
    height: 800,
  };

  it("stores photos for packages that include them", async () => {
    const { service } = setup(PREMIUM);
    expect(await service.uploadImage(owner, "inv-1", upload)).toEqual({
      kind: "uploaded",
      image: {
        path: "invitation-media/inv-1/x.webp",
        width: 1200,
        height: 800,
        alt: "",
      },
    });
  });

  it("refuses photos on Basic and non-image files", async () => {
    const basic = setup(BASIC);
    expect((await basic.service.uploadImage(owner, "inv-1", upload)).kind).toBe(
      "rejected",
    );
    expect(basic.storage.uploadInvitationImage).not.toHaveBeenCalled();

    const premium = setup(PREMIUM);
    expect(
      (
        await premium.service.uploadImage(owner, "inv-1", {
          ...upload,
          contentType: "image/svg+xml",
        })
      ).kind,
    ).toBe("rejected");
  });
});

describe("saveDraft with variants", () => {
  it("stores variant blocks under their renderer code", async () => {
    const { service, invitations } = setup(PREMIUM);
    await service.saveDraft(admin, "inv-1", {
      content: [{ ...cover, type: "cover~row-2" }],
    });
    expect(invitations.saveDraft).toHaveBeenCalledWith("inv-1", {
      content: [cover],
    });
  });
});
