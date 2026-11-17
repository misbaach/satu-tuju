import { describe, expect, it } from "vitest";
import { packageScope } from "./package-scope";

// The keys as the price list stores them (packages.feature_keys).
const BASIC = [
  "maps",
  "countdown",
  "calendar",
  "music",
  "instagram",
  "rsvp",
  "wishes",
  "gift",
  "gallery",
  "active_period",
  "greet_guest",
];
const MEDIUM = [
  "all_basic_designs",
  "wa_blast",
  "rsvp_monitoring",
  "gallery",
  "love_story",
  "guest_entry",
  "gift",
  "maps",
  "wishes",
  "active_period",
  "greet_guest",
  "instagram",
  "countdown",
  "video_gallery",
];
const PRO = [
  "all_basic_designs",
  "wa_blast",
  "rsvp_monitoring_full",
  "gallery",
  "love_story",
  "guest_entry",
  "smart_reminder",
  "gift",
  "maps",
  "active_period",
  "greet_guest",
  "instagram",
  "countdown",
  "video_gallery",
  "video_wishes",
];

describe("packageScope", () => {
  it("keeps Basic to the Basic features", () => {
    expect(packageScope(BASIC)).toEqual({
      loveStory: false,
      videoGallery: false,
      teamGuestEntry: false,
      waBlast: false,
      smartReminder: false,
      rsvpMonitoring: "none",
      videoWishes: false,
    });
  });

  it("gives Medium its features but not Pro's", () => {
    expect(packageScope(MEDIUM)).toEqual({
      loveStory: true,
      videoGallery: true,
      teamGuestEntry: true,
      waBlast: true,
      smartReminder: false,
      rsvpMonitoring: "status",
      videoWishes: false,
    });
  });

  it("gives Pro everything on its list", () => {
    expect(packageScope(PRO)).toEqual({
      loveStory: true,
      videoGallery: true,
      teamGuestEntry: true,
      waBlast: true,
      smartReminder: true,
      rsvpMonitoring: "full",
      videoWishes: true,
    });
  });
});
