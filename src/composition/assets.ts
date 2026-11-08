import "server-only";
import { PUBLIC_STORAGE_BASE_URL } from "@/infrastructure/supabase/public-client";

/** Prefix for image paths in layouts ("<bucket>/<object>"); see StorageImage. */
export const PUBLIC_ASSET_BASE_URL = PUBLIC_STORAGE_BASE_URL;
