import { Suspense } from "react";
import { GuestNameLines } from "./guest-name-lines";
import { LinkGuestName } from "./link-guest-name";

/** The guest's name from their personal link, or from `?to=` on a shared link. */
export function GuestGreeting({
  greeting,
  guestName,
  nameFromLink,
  variant,
}: {
  readonly greeting: string;
  readonly guestName: string | undefined;
  readonly nameFromLink: boolean;
  readonly variant: "cover" | "opening";
}) {
  if (guestName) {
    return (
      <GuestNameLines greeting={greeting} name={guestName} variant={variant} />
    );
  }
  if (nameFromLink) {
    // Read in the browser: the static page is shared by every guest.
    return (
      <Suspense fallback={null}>
        <LinkGuestName greeting={greeting} variant={variant} />
      </Suspense>
    );
  }
  return null;
}
