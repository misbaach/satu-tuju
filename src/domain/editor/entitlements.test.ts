import { describe, expect, it } from "vitest";
import {
  ADMIN_ENTITLEMENTS,
  customerEntitlements,
  findPublishViolations,
} from "./entitlements";

const basicStandard = customerEntitlements({
  includesFullEditor: false,
  includesPhotos: true,
  includesCountdown: true,
  includesAdvancedMedia: false,
  includesLoveStory: false,
  maxPhotos: 10,
  includesFullMotion: false,
  hasCustomizationAddon: false,
});
const basicFullMotion = customerEntitlements({
  includesFullEditor: false,
  includesPhotos: true,
  includesCountdown: true,
  includesAdvancedMedia: false,
  includesLoveStory: false,
  maxPhotos: 10,
  includesFullMotion: true,
  hasCustomizationAddon: false,
});

describe("Full Motion", () => {
  it("is part of the package entitlements", () => {
    expect(basicStandard.fullMotion).toBe(false);
    expect(basicFullMotion.fullMotion).toBe(true);
    expect(ADMIN_ENTITLEMENTS.fullMotion).toBe(true);
  });

  it("cannot be published on a Standard Motion package", () => {
    expect(findPublishViolations([], basicStandard, "full")).toEqual([
      "motion",
    ]);
    expect(findPublishViolations([], basicStandard, "standard")).toEqual([]);
    expect(findPublishViolations([], basicFullMotion, "full")).toEqual([]);
  });
});
