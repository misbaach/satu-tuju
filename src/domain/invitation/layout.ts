import { z } from "zod";
import {
  BLOCK_SCHEMAS,
  type BlockProps,
  type BlockType,
  isBlockType,
} from "./block-schemas";
import { DEFAULT_THEME, type Theme, themeSchema } from "./theme";

/**
 * Stored layout format (invitations.draft_layout / published_layout). Its shape follows the
 * page-builder data format: `root.props` holds the theme, `content` the ordered blocks.
 */
const layoutEnvelopeSchema = z.object({
  root: z.object({ props: z.unknown().optional() }).prefault({}),
  content: z
    .array(z.object({ type: z.string(), props: z.unknown() }))
    .default([]),
});

export type Block = {
  [Type in BlockType]: {
    readonly type: Type;
    readonly props: BlockProps<Type>;
  };
}[BlockType];

export type LayoutIssue =
  | { readonly kind: "invalid_layout" }
  | { readonly kind: "invalid_theme" }
  | {
      readonly kind: "unknown_type";
      readonly index: number;
      readonly type: string;
    }
  | {
      readonly kind: "invalid_props";
      readonly index: number;
      readonly type: string;
    };

export interface ParsedLayout {
  readonly theme: Theme;
  readonly blocks: readonly Block[];
  /** Blocks that were left out so one bad block never breaks the whole page. */
  readonly issues: readonly LayoutIssue[];
}

export interface InvitationFeatures {
  readonly countdown: boolean;
}

function parseTheme(raw: unknown, issues: LayoutIssue[]): Theme {
  const theme = themeSchema.safeParse(raw ?? {});
  if (theme.success) {
    return theme.data;
  }
  issues.push({ kind: "invalid_theme" });
  return DEFAULT_THEME;
}

export function parseLayout(raw: unknown): ParsedLayout {
  const envelope = layoutEnvelopeSchema.safeParse(raw);
  if (!envelope.success) {
    return {
      theme: DEFAULT_THEME,
      blocks: [],
      issues: [{ kind: "invalid_layout" }],
    };
  }

  const issues: LayoutIssue[] = [];
  const theme = parseTheme(envelope.data.root.props, issues);
  const blocks: Block[] = [];

  envelope.data.content.forEach(({ type, props }, index) => {
    if (!isBlockType(type)) {
      issues.push({ kind: "unknown_type", index, type });
      return;
    }
    const parsed = BLOCK_SCHEMAS[type].safeParse(props);
    if (!parsed.success) {
      issues.push({ kind: "invalid_props", index, type });
      return;
    }
    // Safe: `parsed.data` was produced by the schema registered for `type`.
    blocks.push({ type, props: parsed.data } as Block);
  });

  return { theme, blocks, issues };
}

/** Package entitlements that affect rendering (countdown is a Premium feature). */
export function isBlockEnabled(
  block: Block,
  features: InvitationFeatures,
): boolean {
  return block.type !== "countdown" || features.countdown;
}
