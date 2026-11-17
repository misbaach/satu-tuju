import { describe, expect, it } from "vitest";
import { assetUrl } from "./asset-url";
import { imageSchema } from "./block-schemas";

const STORAGE = "https://x.supabase.co/storage/v1/object/public/";

describe("assetUrl", () => {
  it("serves uploads from storage", () => {
    expect(assetUrl("invitation-media/i/p.webp", STORAGE)).toBe(
      `${STORAGE}invitation-media/i/p.webp`,
    );
  });

  it("serves site images from the app's public folder, encoded", () => {
    expect(assetUrl("site/images/Dani & Rinita/1.jpg", STORAGE)).toBe(
      "/images/Dani%20%26%20Rinita/1.jpg",
    );
  });
});

describe("imageSchema", () => {
  const size = { width: 10, height: 10 };

  it("accepts storage and site paths", () => {
    expect(
      imageSchema.safeParse({ path: "library-assets/a.webp", ...size }).success,
    ).toBe(true);
    expect(
      imageSchema.safeParse({
        path: "site/images/Dani & Rinita/1.jpg",
        ...size,
      }).success,
    ).toBe(true);
  });

  it("refuses other places and parent folders", () => {
    for (const path of [
      "payment-proofs/o/p.jpg",
      "site/../.env",
      "site/images/<script>.jpg",
      "https://evil.example/x.jpg",
    ]) {
      expect(imageSchema.safeParse({ path, ...size }).success).toBe(false);
    }
  });
});
