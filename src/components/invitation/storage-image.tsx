import { assetUrl } from "@/domain/invitation/asset-url";
import type { ImageAsset } from "@/domain/invitation/block-schemas";

/**
 * Plain <img> on purpose: images are resized to WebP before upload and served from the
 * Supabase CDN, so no runtime image optimisation (a paid feature on most hosts) is needed.
 */
export function StorageImage({
  image,
  assetBaseUrl,
  className,
  priority = false,
}: {
  readonly image: ImageAsset;
  readonly assetBaseUrl: string;
  readonly className?: string;
  readonly priority?: boolean;
}) {
  return (
    // biome-ignore lint/performance/noImgElement: see component comment
    <img
      src={assetUrl(image.path, assetBaseUrl)}
      alt={image.alt}
      width={image.width}
      height={image.height}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : "auto"}
      decoding="async"
      className={className}
    />
  );
}

/**
 * A photo with a portrait version for phones ("Foto cover mobile"): the browser downloads
 * only the one that fits the screen. Either may be missing; the other is then used.
 */
export function ResponsiveImage({
  desktop,
  mobile,
  assetBaseUrl,
  className,
  priority = false,
}: {
  readonly desktop: ImageAsset | undefined;
  readonly mobile: ImageAsset | undefined;
  readonly assetBaseUrl: string;
  readonly className?: string;
  readonly priority?: boolean;
}) {
  const fallback = mobile ?? desktop;
  if (!fallback) return null;
  if (!desktop || !mobile) {
    return (
      <StorageImage
        image={fallback}
        assetBaseUrl={assetBaseUrl}
        className={className}
        priority={priority}
      />
    );
  }
  return (
    <picture>
      <source
        media="(min-width: 768px)"
        srcSet={assetUrl(desktop.path, assetBaseUrl)}
        width={desktop.width}
        height={desktop.height}
      />
      <StorageImage
        image={mobile}
        assetBaseUrl={assetBaseUrl}
        className={className}
        priority={priority}
      />
    </picture>
  );
}
