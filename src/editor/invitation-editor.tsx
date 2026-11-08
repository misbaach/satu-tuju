"use client";

import "@puckeditor/core/puck.css";
import "./editor.css";
import {
  type Data,
  type Permissions,
  Puck,
  type UiState,
} from "@puckeditor/core";
import { type ReactNode, useMemo, useState, useTransition } from "react";
import type { ThemeChoice } from "@/application/editor/invitation-editor-service";
import type { EditorEntitlements } from "@/domain/editor/entitlements";
import type { LibraryComponent } from "@/domain/editor/library";
import {
  type EditorActionResult,
  type EditorChrome,
  EditorChromeContext,
} from "./editor-chrome";
import type { EditorEnvironment } from "./editor-context";
import { EditorShell } from "./editor-shell";
import { buildPuckConfig } from "./puck-config";
import { PUCK_DICTIONARY } from "./puck-dictionary";
import { withDefaultProps } from "./with-default-props";

export type { EditorActionResult } from "./editor-chrome";

/** Without arrange rights the layout is fixed and only component content is editable. */
const CONTENT_ONLY: Partial<Permissions> = {
  drag: false,
  duplicate: false,
  delete: false,
  insert: false,
};

/** The layout is our own (EditorShell); Puck's sidebars stay closed. */
const INITIAL_UI: Partial<UiState> = {
  leftSideBarVisible: false,
  rightSideBarVisible: false,
};

type EditorAction = (data: Data) => Promise<EditorActionResult>;

export function InvitationEditor({
  components,
  entitlements,
  templates,
  initialData,
  environment,
  address,
  shareHref,
  publishStatus,
  publishLabel,
  onSaveDraft,
  onPublish,
  onSaveAsTheme,
}: {
  readonly components: readonly LibraryComponent[];
  readonly entitlements: EditorEntitlements;
  readonly templates: readonly ThemeChoice[];
  readonly initialData: Data;
  readonly environment: EditorEnvironment;
  readonly address: ReactNode;
  readonly shareHref: string;
  readonly publishStatus: string;
  readonly publishLabel: string;
  readonly onSaveDraft: EditorAction;
  readonly onPublish: EditorAction;
  /** Admins only. */
  readonly onSaveAsTheme?: (
    name: string,
    data: Data,
  ) => Promise<EditorActionResult>;
}) {
  const config = useMemo(
    () => buildPuckConfig(components, environment),
    [components, environment],
  );
  // Read once: later server refreshes must never overwrite edits that are still on screen.
  const [data] = useState(() => withDefaultProps(initialData, components));
  const [result, setResult] = useState<EditorActionResult | null>(null);
  const [isPending, startTransition] = useTransition();

  const run = (action: EditorAction) => (current: Data) =>
    startTransition(async () => {
      const outcome = await action(current);
      startTransition(() => setResult(outcome));
    });

  const chrome: EditorChrome = {
    components,
    entitlements,
    templates,
    address,
    shareHref,
    publishStatus,
    publishLabel,
    result,
    isPending,
    saveDraft: run(onSaveDraft),
    publish: run(onPublish),
    saveAsTheme: onSaveAsTheme
      ? (name, current) => run((data) => onSaveAsTheme(name, data))(current)
      : undefined,
  };

  return (
    <EditorChromeContext value={chrome}>
      <Puck
        config={config}
        data={data}
        permissions={entitlements.canArrange ? undefined : CONTENT_ONLY}
        ui={INITIAL_UI}
        dictionary={PUCK_DICTIONARY}
        height="100%"
      >
        <EditorShell />
      </Puck>
    </EditorChromeContext>
  );
}
