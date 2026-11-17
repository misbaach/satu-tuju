/**
 * Where an invitation image lives. Uploads are in a public Supabase bucket
 * ("invitation-media/…", "library-assets/…"). Images shipped with the app itself sit in
 * Next.js' `public/` folder and are stored as "site/<path inside public>", e.g.
 * "site/images/Dani & Rinita/1.jpg" for public/images/Dani & Rinita/1.jpg. Those deploy
 * with the code, which suits example themes; customers' photos always go to storage.
 */
export const SITE_ASSET_PREFIX = "site/";

export function isSiteAsset(path: string): boolean {
  return path.startsWith(SITE_ASSET_PREFIX);
}

/** Browser URL of an image path: storage paths under `storageBaseUrl`, site paths from "/". */
export function assetUrl(path: string, storageBaseUrl: string): string {
  if (!isSiteAsset(path)) return `${storageBaseUrl}${path}`;
  const segments = path.slice(SITE_ASSET_PREFIX.length).split("/");
  return `/${segments.map(encodeURIComponent).join("/")}`;
}
