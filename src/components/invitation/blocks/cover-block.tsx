import type { BlockProps } from "@/domain/invitation/block-schemas";
import { GuestGreeting } from "../guest-greeting";
import type { RenderContext } from "../render-context";
import { ResponsiveImage, StorageImage } from "../storage-image";

export function CoverBlock({
  props,
  context,
}: {
  readonly props: BlockProps<"cover">;
  readonly context: RenderContext;
}) {
  return (
    <header className="relative isolate flex min-h-[var(--inv-cover-height,100dvh)] flex-col items-center justify-center overflow-hidden px-6 py-16 text-center">
      {props.backgroundImage || props.backgroundImageMobile ? (
        <>
          <ResponsiveImage
            desktop={props.backgroundImage}
            mobile={props.backgroundImageMobile}
            assetBaseUrl={context.assetBaseUrl}
            priority
            className="absolute inset-0 -z-20 h-full w-full object-cover"
          />
          <div className="absolute inset-0 -z-10 bg-(--inv-background)/70" />
        </>
      ) : null}
      {props.logo ? (
        <StorageImage
          image={props.logo}
          assetBaseUrl={context.assetBaseUrl}
          priority
          className="mb-4 max-h-28 w-auto max-w-[50%] object-contain"
        />
      ) : null}
      <p className="text-sm uppercase tracking-[0.3em] text-(--inv-secondary)">
        {props.eyebrow}
      </p>
      <h1 className="my-4 inv-accent text-5xl leading-tight text-(--inv-primary)">
        {props.title}
      </h1>
      {props.dateText ? (
        <p className="inv-heading text-lg">{props.dateText}</p>
      ) : null}
      {props.bottomText ? (
        <p className="mt-3 text-sm tracking-wide text-(--inv-secondary)">
          {props.bottomText}
        </p>
      ) : null}
      {/* Space is reserved so a name read in the browser does not shift the page. */}
      <div className="mt-12 min-h-16 space-y-1">
        <GuestGreeting
          greeting={props.guestGreeting}
          guestName={context.guestName}
          nameFromLink={context.guestNameFromLink === true}
          variant="cover"
        />
      </div>
    </header>
  );
}
