import "server-only";
import type { Metadata } from "next";
import type { PublicInvitation } from "@/application/invitation/public-invitation-service";
import { assetUrl } from "@/domain/invitation/asset-url";
import { env } from "@/infrastructure/env";
import { PUBLIC_ASSET_BASE_URL } from "./assets";

const SITE_NAME = "Undangan Digital Kita";

/**
 * WhatsApp is the main way invitations are shared, so the preview must carry the couple's
 * names and cover photo. The guest's name is deliberately never included: a forwarded
 * preview must not leak who the personal link belongs to.
 */
export function invitationMetadata(invitation: PublicInvitation): Metadata {
  const cover = invitation.blocks.find((block) => block.type === "cover");
  const props = cover?.type === "cover" ? cover.props : null;
  const title = props?.title
    ? `${props.title} — Undangan Pernikahan`
    : "Undangan Pernikahan";
  const description = props?.dateText
    ? `${props.title} · ${props.dateText}`
    : `Undangan pernikahan digital dari ${SITE_NAME}.`;
  const image = props?.backgroundImage ?? props?.backgroundImageMobile;
  // Link previews need an absolute URL, also for images shipped in `public/`.
  const imageUrl = image
    ? new URL(
        assetUrl(image.path, PUBLIC_ASSET_BASE_URL),
        env.siteUrl,
      ).toString()
    : undefined;
  const url = new URL(`/u/${invitation.slug}`, env.siteUrl).toString();

  return {
    title,
    description,
    alternates: { canonical: url },
    robots: { index: false, follow: false },
    openGraph: {
      title,
      description,
      url,
      siteName: SITE_NAME,
      locale: "id_ID",
      type: "website",
      ...(imageUrl && image
        ? {
            images: [
              {
                url: imageUrl,
                alt: title,
                width: image.width,
                height: image.height,
              },
            ],
          }
        : {}),
    },
    twitter: {
      card: imageUrl ? "summary_large_image" : "summary",
      title,
      description,
      ...(imageUrl ? { images: [imageUrl] } : {}),
    },
  };
}
