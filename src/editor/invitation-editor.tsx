"use client";

import "@puckeditor/core/puck.css";
import "./editor.css";
import {
  type Data,
  type Permissions,
  Puck,
  type UiState,
} from "@puckeditor/core";
import {
  type ReactNode,
  useEffect,
  useMemo,
  useState,
  useTransition,
} from "react";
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
/**
 * The preview is a phone: no classic scrollbar inside it. On Windows that scrollbar
 * takes 17px, so the invitation would be laid out at 358px instead of the device's
 * 375px, unlike any real phone (they use overlay scrollbars).
 */
function PreviewFrame({
  children,
  document: frame,
}: {
  readonly children: ReactNode;
  readonly document?: Document;
}) {
  useEffect(() => {
    if (!frame) return;
    const style = frame.createElement("style");
    style.textContent =
      "html{scrollbar-width:none}html::-webkit-scrollbar{display:none}";
    frame.head.appendChild(style);
    return () => style.remove();
  }, [frame]);
  return <>{children}</>;
}

const OVERRIDES = { iframe: PreviewFrame };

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
  navigation,
  notice,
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
  readonly navigation: ReactNode;
  readonly notice: ReactNode;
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
    navigation,
    notice,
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
        overrides={OVERRIDES}
        height="100%"
      >
        <EditorShell />
      </Puck>
    </EditorChromeContext>
  );
}
