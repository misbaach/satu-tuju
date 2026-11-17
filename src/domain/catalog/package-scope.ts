/**
 * What a package lets the team and the customer use, from its feature keys
 * (packages.feature_keys, the same list the price list shows). One source, so a Basic
 * checkout never gets a Medium or Pro feature, in the editor or in the team's tools.
 */
export interface PackageScope {
  /** "Love story" section (Medium, Pro). */
  readonly loveStory: boolean;
  /** "Galeri video (YouTube)" (Medium, Pro). */
  readonly videoGallery: boolean;
  /** "Pengisian tamu undangan oleh tim": the team writes the list and sends (Medium, Pro). */
  readonly teamGuestEntry: boolean;
  /** "WA blast": a WhatsApp quota, extendable with the +50 add-on (Medium, Pro). */
  readonly waBlast: boolean;
  /** "Smart reminder": scheduled reminders and thank-you messages (Pro). */
  readonly smartReminder: boolean;
  /** "RSVP monitoring" (Medium: who answered), "penuh" (Pro: also how many people). */
  readonly rsvpMonitoring: "none" | "status" | "full";
  /** "Video wishes" (Pro). */
  readonly videoWishes: boolean;
}

export function packageScope(featureKeys: readonly string[]): PackageScope {
  const has = (key: string) => featureKeys.includes(key);
  return {
    loveStory: has("love_story"),
    videoGallery: has("video_gallery"),
    teamGuestEntry: has("guest_entry"),
    waBlast: has("wa_blast"),
    smartReminder: has("smart_reminder"),
    rsvpMonitoring: has("rsvp_monitoring_full")
      ? "full"
      : has("rsvp_monitoring")
        ? "status"
        : "none",
    videoWishes: has("video_wishes"),
  };
}
