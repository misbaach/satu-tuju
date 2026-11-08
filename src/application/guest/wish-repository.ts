/** One wish as the couple sees it in "Ucapan Pernikahan". */
export interface WishEntry {
  readonly id: string;
  readonly guestName: string;
  readonly message: string;
  readonly createdAt: string;
  /** False while it waits for review ("Tinjau"). */
  readonly published: boolean;
}

export const WISH_ACTIONS = ["publish", "delete"] as const;
export type WishAction = (typeof WISH_ACTIONS)[number];

/** Wishes of one invitation; RLS limits every call to the owner and admins. */
export interface WishRepository {
  /** Newest first. */
  list(invitationId: string): Promise<readonly WishEntry[]>;
  isModerated(invitationId: string): Promise<boolean>;
  setModerated(invitationId: string, moderated: boolean): Promise<void>;
  /** Returns how many wishes changed. */
  apply(
    invitationId: string,
    action: WishAction,
    ids: readonly string[],
  ): Promise<number>;
}
