import Image from "next/image";

/**
 * The Satutuju logo: emblem and name, navy on transparent, so it reads on blush and white.
 * The file (public/brand/logo-satutuju.png, 239×176) is already cut to size, 4x the 44 px it
 * usually shows at, so it is served as it is. The original is in design-system/brand/.
 */
export function BrandLogo({
  className = "h-11 w-auto",
}: {
  /** Set the height; the width follows. */
  readonly className?: string;
}) {
  return (
    <Image
      src="/brand/logo-satutuju.png"
      width={239}
      height={176}
      alt="Satutuju"
      unoptimized
      loading="eager"
      className={className}
    />
  );
}
