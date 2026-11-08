import type { GuestView } from "@/application/guest/guest-repository";

export type Dialog =
  | { kind: "add" }
  | { kind: "detail"; guest: GuestView }
  | { kind: "bulk" }
  | { kind: "import" }
  | null;

export interface RowProps {
  readonly guest: GuestView;
  /** The invitation text for this guest (the copy button). */
  readonly message: string;
  readonly checked: boolean;
  readonly onCheck: (checked: boolean) => void;
  readonly onOpen: () => void;
}
