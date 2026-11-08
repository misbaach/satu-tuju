import "server-only";
import { env } from "@/infrastructure/env";

/** Absolute link for messages sent outside the app (WhatsApp). */
export function toSiteUrl(path: string): string {
  return new URL(path, env.siteUrl).toString();
}
