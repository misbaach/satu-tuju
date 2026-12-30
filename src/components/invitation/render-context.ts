import type { ReactNode } from "react";
import type { GuestRsvp, GuestWish } from "@/domain/guest/guest-response";
import type {
  BlockProps,
  BlockType,
  ImageAsset,
} from "@/domain/invitation/block-schemas";
import type { Theme } from "@/domain/invitation/theme";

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
  /** The theme's ornament set; "safir" draws every block with its own layout (safir/). */
  readonly decor?: Theme["decor"];
  /** Safir: the cover photo (the phone one first), reused faded behind sections. */
  readonly coverPhoto?: ImageAsset;
  /**
   * Safir: the closing's wide photo, the cover's desktop photo first: the closing frame
   * is landscape, so a cover with both photos shows a different one at the end.
   */
  readonly closingPhoto?: ImageAsset;
  /** Safir: a text block that ends the invitation is drawn as the closing. */
  readonly closingId?: string;
  /** Safir: where the cover's "save the date" button jumps to. */
  readonly saveDateId?: string;
  /** Safir: the RSVP shown inside the wishes card, when the two blocks sit together. */
  readonly rsvp?: BlockProps<"rsvp">;
}

/** Draws one block type; block-registry.tsx keeps one per type (Safir its own set). */
export type BlockRenderer<Type extends BlockType> = (input: {
  readonly props: BlockProps<Type>;
  readonly context: RenderContext;
}) => ReactNode;
