"use client";

import type { Data } from "@puckeditor/core";
import dynamic from "next/dynamic";
import { type ReactNode, useMemo } from "react";
import type { ThemeChoice } from "@/application/editor/invitation-editor-service";
import type { EditorEntitlements } from "@/domain/editor/entitlements";
import type { LibraryComponent } from "@/domain/editor/library";
import type { EditorEnvironment } from "@/editor/editor-context";
import { uploadImageAction } from "../actions";
import { publishAction, saveAsThemeAction, saveDraftAction } from "./actions";

// The editor is browser-only and heavy (~150 KB gzip); load it on demand, never on the server.
const InvitationEditor = dynamic(
  () =>
    import("@/editor/invitation-editor").then((mod) => mod.InvitationEditor),
  {
    ssr: false,
    loading: () => <p className="p-6 text-ink-soft">Memuat editor…</p>,
  },
);

/** Binds the editor to this invitation's server actions. */
export function EditorClient({
  invitationId,
  components,
  entitlements,
  templates,
  initialData,
  assetBaseUrl,
  canSaveAsTheme,
  address,
  navigation,
  notice,
  shareHref,
  publishStatus,
  publishLabel,
}: {
  readonly invitationId: string;
  readonly canSaveAsTheme: boolean;
  readonly components: readonly LibraryComponent[];
  readonly entitlements: EditorEntitlements;
  readonly templates: readonly ThemeChoice[];
  readonly initialData: Data;
  readonly assetBaseUrl: string;
  /** Shown in the editor's top bar (the link and its slug form). */
  readonly address: ReactNode;
  /** Top bar: the way back and the steps. */
  readonly navigation: ReactNode;
  /** Top bar: a warning chip, or nothing. */
  readonly notice: ReactNode;
  readonly shareHref: string;
  readonly publishStatus: string;
  readonly publishLabel: string;
}) {
  const environment = useMemo<EditorEnvironment>(
    () => ({
      assetBaseUrl,
      photosAllowed: entitlements.photos,
      uploadImage: (formData) => uploadImageAction(invitationId, formData),
    }),
    [assetBaseUrl, entitlements.photos, invitationId],
  );
  return (
    <InvitationEditor
      components={components}
      entitlements={entitlements}
      templates={templates}
      initialData={initialData}
      environment={environment}
      address={address}
      navigation={navigation}
      notice={notice}
      shareHref={shareHref}
      publishStatus={publishStatus}
      publishLabel={publishLabel}
      onSaveDraft={(data) => saveDraftAction(invitationId, data)}
      onPublish={(data) => publishAction(invitationId, data)}
      onSaveAsTheme={canSaveAsTheme ? saveAsThemeAction : undefined}
    />
  );
}
