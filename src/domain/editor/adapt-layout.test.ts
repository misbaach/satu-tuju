import { describe, expect, it } from "vitest";
import { adaptLayoutToEntitlements } from "./adapt-layout";
import { ADMIN_ENTITLEMENTS, customerEntitlements } from "./entitlements";

const photo = { path: "invitation-media/i/p.webp", width: 10, height: 10 };

const basic = customerEntitlements({
  includesFullEditor: false,
  includesPhotos: false,
  includesCountdown: false,
  includesAdvancedMedia: false,
  maxPhotos: null,
  hasCustomizationAddon: false,
});

const themeTemplate = {
  root: { props: { palette: { primary: "#123456" } } },
  content: [
    {
      type: "cover",
      props: { id: "c", title: "A & B", backgroundImage: photo },
    },
    {
      type: "countdown",
      props: { id: "cd", target: "2027-01-01T09:00:00+07:00" },
    },
    { type: "gallery", props: { id: "g", photos: [] } },
    {
      type: "couple",
      props: { id: "p", partners: [{ name: "A", photo }, { name: "B" }] },
    },
    { type: "future-widget", props: { id: "f" } },
  ],
};

describe("adaptLayoutToEntitlements", () => {
  it("removes components and photos a Basic package does not include", () => {
    expect(adaptLayoutToEntitlements(themeTemplate, basic)).toEqual({
      root: themeTemplate.root,
      content: [
        { type: "cover", props: { id: "c", title: "A & B" } },
        {
          type: "couple",
          props: { id: "p", partners: [{ name: "A" }, { name: "B" }] },
        },
        { type: "future-widget", props: { id: "f" } },
      ],
    });
  });

  it("keeps half-filled components (an empty gallery) for packages with photos", () => {
    const adapted = adaptLayoutToEntitlements(
      themeTemplate,
      ADMIN_ENTITLEMENTS,
    );
    expect(adapted).toEqual(themeTemplate);
  });

  it("leaves non-layout data untouched", () => {
    expect(adaptLayoutToEntitlements(null, basic)).toBeNull();
    expect(adaptLayoutToEntitlements({}, basic)).toEqual({});
  });
});
