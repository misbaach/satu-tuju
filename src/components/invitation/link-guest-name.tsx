"use client";

import { useSearchParams } from "next/navigation";
import {
  GUEST_NAME_PARAM,
  parseLinkGuestName,
} from "@/domain/invitation/invitation-link";
import { GuestNameLines } from "./guest-name-lines";

/** Shows the greeting when the shared link carries `?to=<nama>`; nothing otherwise. */
export function LinkGuestName({
  greeting,
  variant,
}: {
  readonly greeting: string;
  readonly variant: "cover" | "opening";
}) {
  const name = parseLinkGuestName(useSearchParams().get(GUEST_NAME_PARAM));
  return name ? (
    <GuestNameLines greeting={greeting} name={name} variant={variant} />
  ) : null;
}
