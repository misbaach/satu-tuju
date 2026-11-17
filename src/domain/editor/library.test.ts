import { describe, expect, it } from "vitest";
import { parseLayout } from "@/domain/invitation/layout";
import {
  ADMIN_ENTITLEMENTS,
  customerEntitlements,
  findPublishViolations,
} from "./entitlements";
import { buildComponentLibrary, type LibraryComponentRecord } from "./library";
import { normalizeVariantTypes } from "./variants";

const textFields = {
  fields: { title: { type: "text", label: "Judul" } },
};

function record(
  overrides: Partial<LibraryComponentRecord> & { code: string },
): LibraryComponentRecord {
  return {
    id: `row-${overrides.code}`,
    name: overrides.code,
    defaultProps: {},
    propsSchema: textFields,
    isAdvancedMedia: false,
    availableToCustomers: true,
    ...overrides,
  };
}

const basic = customerEntitlements({
  includesFullEditor: false,
  includesPhotos: false,
  includesCountdown: false,
  includesAdvancedMedia: false,
  includesLoveStory: false,
  maxPhotos: null,
  includesFullMotion: false,
  hasCustomizationAddon: false,
});

describe("customerEntitlements", () => {
  it("only lets Premium or the customization add-on rearrange components", () => {
    expect(basic.canArrange).toBe(false);
    expect(
      customerEntitlements({
        includesFullEditor: false,
        includesPhotos: false,
        includesCountdown: false,
        includesAdvancedMedia: false,
        includesLoveStory: false,
        maxPhotos: null,
        includesFullMotion: false,
        hasCustomizationAddon: true,
      }).canArrange,
    ).toBe(true);
  });
});

describe("buildComponentLibrary", () => {
  it("leaves out unknown codes and malformed field definitions", () => {
    const { components, issues } = buildComponentLibrary(
      [
        record({ code: "cover" }),
        record({ code: "hologram" }),
        record({
          code: "text",
          propsSchema: { fields: { x: { type: "bogus" } } },
        }),
      ],
      ADMIN_ENTITLEMENTS,
    );
    expect(components.map((component) => component.type)).toEqual(["cover"]);
    expect(issues).toEqual([
      { code: "hologram", reason: "unknown_code" },
      { code: "text", reason: "invalid_props_schema" },
    ]);
  });

  it("hides package-gated and admin-only components from customers", () => {
    const records = [
      record({ code: "cover" }),
      record({ code: "gallery" }),
      record({ code: "countdown" }),
      record({ code: "text", availableToCustomers: false }),
      record({ code: "event", isAdvancedMedia: true }),
    ];

    expect(
      buildComponentLibrary(records, basic).components.map((c) => c.type),
    ).toEqual(["cover"]);
    expect(
      buildComponentLibrary(records, ADMIN_ENTITLEMENTS).components.map(
        (c) => c.type,
      ),
    ).toEqual(["cover", "gallery", "countdown", "text", "event"]);
  });

  it("offers later rows of a code as variants with their own key", () => {
    const { components } = buildComponentLibrary(
      [
        record({ id: "a", code: "cover", name: "Sampul A" }),
        record({ id: "b", code: "cover", name: "Sampul B" }),
      ],
      ADMIN_ENTITLEMENTS,
    );
    expect(
      components.map(({ key, type, label }) => ({ key, type, label })),
    ).toEqual([
      { key: "cover", type: "cover", label: "Sampul A" },
      { key: "cover~b", type: "cover", label: "Sampul B" },
    ]);
  });

  it("accepts nested array fields", () => {
    const { components } = buildComponentLibrary(
      [
        record({
          code: "couple",
          propsSchema: {
            fields: {
              partners: {
                type: "array",
                label: "Mempelai",
                min: 2,
                max: 2,
                fields: { name: { type: "text", label: "Nama" } },
              },
            },
          },
        }),
      ],
      ADMIN_ENTITLEMENTS,
    );
    expect(components[0]?.fields.partners?.type).toBe("array");
  });
});

describe("findPublishViolations", () => {
  const blocks = parseLayout({
    content: [
      {
        type: "countdown",
        props: { id: "cd", target: "2027-01-01T09:00:00+07:00" },
      },
      {
        type: "cover",
        props: {
          id: "c",
          title: "A & B",
          backgroundImage: {
            path: "invitation-media/x/y.webp",
            width: 10,
            height: 10,
          },
        },
      },
    ],
  }).blocks;

  it("reports features the package does not include", () => {
    expect(findPublishViolations(blocks, basic)).toEqual([
      "photos",
      "countdown",
    ]);
  });

  it("allows everything for admins", () => {
    expect(findPublishViolations(blocks, ADMIN_ENTITLEMENTS)).toEqual([]);
  });

  it("keeps the gallery within the package's photos", () => {
    const photo = {
      path: "invitation-media/x/a.webp",
      width: 1,
      height: 1,
      alt: "",
    };
    const gallery = parseLayout({
      content: [
        {
          type: "gallery",
          props: {
            id: "g",
            photos: Array.from({ length: 10 }, () => ({ photo })),
          },
        },
      ],
    }).blocks;
    const nine = { ...ADMIN_ENTITLEMENTS, maxPhotos: 9 };
    expect(findPublishViolations(gallery, nine)).toEqual(["photoLimit"]);
    expect(findPublishViolations(gallery, ADMIN_ENTITLEMENTS)).toEqual([]);
  });

  it("allows RSVP on every package: shared-link guests type their name", () => {
    const rsvp = parseLayout({
      content: [{ type: "rsvp", props: { id: "r" } }],
    }).blocks;
    expect(findPublishViolations(rsvp, basic)).toEqual([]);
  });
});

describe("normalizeVariantTypes", () => {
  it("stores variant blocks under their renderer code", () => {
    expect(
      normalizeVariantTypes({
        root: {},
        content: [
          { type: "cover~b", props: { id: "1" } },
          { type: "text", props: { id: "2" } },
        ],
      }),
    ).toEqual({
      root: {},
      content: [
        { type: "cover", props: { id: "1" } },
        { type: "text", props: { id: "2" } },
      ],
    });
  });

  it("leaves non-layout data untouched", () => {
    expect(normalizeVariantTypes("x")).toBe("x");
  });
});
