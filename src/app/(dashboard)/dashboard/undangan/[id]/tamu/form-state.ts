import type { ImportIssue } from "@/domain/guest/guest-import";
import type { MessageBase } from "@/domain/messaging/message-values";

/** Result of a guest or group form, shown in its dialog. */
export interface GuestActionState {
  readonly ok?: boolean;
  readonly message?: string;
  readonly fieldErrors?: Readonly<Record<string, string>>;
  /** Increments on every successful save so a form can reset itself. */
  readonly savedCount?: number;
}

export interface ImportState {
  readonly result?: {
    readonly importedCount: number;
    readonly issues: readonly ImportIssue[];
    readonly truncated: boolean;
  };
  readonly error?: string;
}

/** An event the team can switch on or off per guest or group ("Sesi Acara"). */
export interface EventOption {
  readonly title: string;
  /** "Sabtu, 12 Desember 2026 · 08:00–10:00". */
  readonly when: string;
}

/** What the dialogs need to know about the groups. */
export interface GroupOption {
  readonly name: string;
  readonly eventTitles: readonly string[] | null;
}

/** A template the team can send: built-in or their own. */
export interface SendTemplate {
  readonly key: string;
  readonly title: string;
  readonly body: string;
  readonly kind: "invitation" | "reminder" | "thank_you";
}

/** What copying the invitation needs. */
export interface SendingData {
  /** "Template Teks": the saved message. */
  readonly message: string;
  readonly templates: readonly SendTemplate[];
  readonly base: MessageBase;
  /** Guest id -> the link that guest receives. */
  readonly links: Readonly<Record<string, string>>;
}
