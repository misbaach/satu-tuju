"use client";

import { createUsePuck, type Data, useGetPuck } from "@puckeditor/core";
import { createContext, type ReactNode, useContext, useMemo } from "react";
import type { ThemeChoice } from "@/application/editor/invitation-editor-service";
import type { EditorEntitlements } from "@/domain/editor/entitlements";
import type { LibraryComponent } from "@/domain/editor/library";
import {
  DEFAULT_THEME,
  type Theme,
  themeSchema,
} from "@/domain/invitation/theme";

export interface EditorActionResult {
  readonly ok: boolean;
  readonly message: string;
}

/**
 * Everything the editor chrome (top bar and side panels) needs besides Puck's own state.
 * Panels and overrides read it from context, so Puck receives stable plugin and override
 * objects and never remounts them when, say, a save result arrives.
 */
export interface EditorChrome {
  readonly components: readonly LibraryComponent[];
  readonly entitlements: EditorEntitlements;
  readonly templates: readonly ThemeChoice[];
  /** The invitation link with its slug form. */
  readonly address: ReactNode;
  /** Start of the top bar: the way back and the team's steps. */
  readonly navigation: ReactNode;
  /** A warning chip in the top bar, e.g. "Data undangan belum diisi". */
  readonly notice: ReactNode;
  readonly shareHref: string;
  readonly publishStatus: string;
  /** The main button, e.g. "Kirim ke customer" before approval. */
  readonly publishLabel: string;
  readonly result: EditorActionResult | null;
  readonly isPending: boolean;
  readonly saveDraft: (data: Data) => void;
  readonly publish: (data: Data) => void;
  /** Admins only. */
  readonly saveAsTheme: ((name: string, data: Data) => void) | undefined;
}

export const EditorChromeContext = createContext<EditorChrome | null>(null);

export function useEditorChrome(): EditorChrome {
  const chrome = useContext(EditorChromeContext);
  if (!chrome) {
    throw new Error("useEditorChrome must be used inside InvitationEditor");
  }
  return chrome;
}

export const usePuck = createUsePuck();

/** The theme on the layout root, with a writer that keeps every other root prop. */
export function useEditorTheme(): {
  readonly theme: Theme;
  readonly update: (patch: Partial<Theme>) => void;
} {
  const rootProps = usePuck((s) => s.appState.data.root.props);
  const getPuck = useGetPuck();
  const theme = useMemo(() => {
    const parsed = themeSchema.safeParse(rootProps ?? {});
    return parsed.success ? parsed.data : DEFAULT_THEME;
  }, [rootProps]);
  const update = (patch: Partial<Theme>) => {
    const { appState, dispatch } = getPuck();
    const { root } = appState.data;
    dispatch({
      type: "replaceRoot",
      // Theme keys are plain root props (see puck-config's root defaults).
      root: { ...root, props: { ...root.props, ...(patch as object) } },
    });
  };
  return { theme, update };
}
