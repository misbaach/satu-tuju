import type { MessageKind } from "@/domain/messaging/message-template";

export interface TemplateDraft {
  readonly id: string | null;
  readonly kind: MessageKind;
  readonly title: string;
  readonly body: string;
  readonly editCount: number;
}
