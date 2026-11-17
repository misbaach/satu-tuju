import type { GuestRsvp, GuestWish } from "@/domain/guest/guest-response";

/** Result of an RSVP or wish form, shown under the form. */
export type GuestResponseState =
  | { readonly kind: "idle" }
  | { readonly kind: "saved"; readonly message: string }
  | { readonly kind: "error"; readonly message: string };

export type GuestResponseAction = (
  state: GuestResponseState,
  formData: FormData,
) => Promise<GuestResponseState>;

/**
 * Who is answering and the server actions that record it. Personal links carry the
 * guest's token; on the shared link (Basic) there is none and guests type their name.
 */
export interface GuestSession {
  readonly accessToken?: string;
  readonly rsvp: GuestRsvp | null;
  readonly submitRsvp: GuestResponseAction;
  readonly submitWish: GuestResponseAction;
}

export interface RenderContext {
  /** Present only on per-guest links; Basic invitations are not personalised. */
  readonly guestName?: string;
  /**
   * Shared (Basic) link: the name comes from `?to=` and is read in the browser, so the
   * page itself stays one static, cacheable document.
   */
  readonly guestNameFromLink?: boolean;
  /** Public Storage URL prefix that image paths are appended to. */
  readonly assetBaseUrl: string;
  readonly guest?: GuestSession;
  /** "Ucapan & Doa" already sent, newest first. */
  readonly wishes?: readonly GuestWish[];
  /** The couple's names from the cover, for "Simpan ke kalender". */
  readonly coupleTitle?: string;
  /** Titles of the invitation's events, for "RSVP per acara". */
  readonly eventTitles?: readonly string[];
  /**
   * A small preview (home page, gallery), not the invitation itself: its photos are not
   * the page's main content, so they are not fetched at high priority (and prefetching
   * such a page never preloads an image the current page does not show).
   */
  readonly preview?: boolean;
}
