"use client";

import type { ComponentConfig, Config } from "@puckeditor/core";
import type { ReactNode } from "react";
import { renderBlock } from "@/components/invitation/block-registry";
import { ThemeRoot } from "@/components/invitation/invitation-view";
import type { RenderContext } from "@/components/invitation/render-context";
import type { LibraryComponent } from "@/domain/editor/library";
import {
  BLOCK_SCHEMAS,
  type BlockType,
  type ImageAsset,
} from "@/domain/invitation/block-schemas";
import type { Block } from "@/domain/invitation/layout";
import { DEFAULT_THEME, themeSchema } from "@/domain/invitation/theme";
import { usePuck } from "./editor-chrome";
import type { EditorEnvironment } from "./editor-context";
import { toPuckFields } from "./puck-fields";

/** Guest name shown while editing, so personalised parts stay visible. */
const PREVIEW_GUEST_NAME = "Nama Tamu";

/**
 * Sections switched off in "Susunan" stay in the editor preview, faded and labelled, so
 * they can still be selected and edited. Puck marks each section with its id.
 */
function HiddenBlocksStyle({ ids }: { readonly ids: readonly string[] }) {
  if (ids.length === 0) return null;
  const selector = ids
    .map((id) => `[data-puck-component="${CSS.escape(id)}"]`)
    .join(",");
  return (
    <style>{`${selector}{opacity:.4;position:relative}${ids
      .map(
        (id) =>
          `[data-puck-component="${CSS.escape(id)}"]::before{content:"Disembunyikan";position:absolute;top:8px;left:8px;z-index:2;padding:2px 8px;border-radius:999px;background:#1c1917;color:#fff;font:600 11px/1.6 system-ui,sans-serif}`,
      )
      .join("")}`}</style>
  );
}

function IncompleteBlock({ label }: { readonly label: string }) {
  return (
    <div className="m-4 rounded-lg border-2 border-dashed border-accent/60 bg-accent-soft p-4 text-center text-sm text-ink">
      {label}: lengkapi isiannya di Susunan.
    </div>
  );
}

/**
 * Renders a component exactly as guests will see it, validating props on every edit.
 * While a field is incomplete the guest renderer is replaced by a hint.
 */
function renderValidated(
  type: BlockType,
  label: string,
  props: unknown,
  context: RenderContext,
): ReactNode {
  const parsed = BLOCK_SCHEMAS[type].safeParse(props);
  if (!parsed.success) {
    return <IncompleteBlock label={label} />;
  }
  // Safe: parsed.data comes from the schema registered for `type`.
  return renderBlock({ type, props: parsed.data } as Block, context);
}

interface CoverImages {
  readonly backgroundImage?: ImageAsset;
  readonly backgroundImageMobile?: ImageAsset;
}

/**
 * A section in the editor preview. Safir draws its own layouts, so its blocks need the
 * theme's ornament set (from the layout root) and the cover photo it reuses.
 */
function EditorBlock({
  type,
  label,
  props,
  context,
}: {
  readonly type: BlockType;
  readonly label: string;
  readonly props: unknown;
  readonly context: RenderContext;
}) {
  const decor = usePuck(
    (s) =>
      (s.appState.data.root.props as { decor?: unknown } | undefined)?.decor,
  );
  const cover = usePuck(
    (s) =>
      s.appState.data.content.find((item) => item.type === "cover")?.props as
        | CoverImages
        | undefined,
  );
  if (decor !== "safir") return renderValidated(type, label, props, context);
  const coverPhoto = cover?.backgroundImageMobile ?? cover?.backgroundImage;
  const closingPhoto = cover?.backgroundImage ?? cover?.backgroundImageMobile;
  return renderValidated(type, label, props, {
    ...context,
    decor: "safir",
    ...(coverPhoto ? { coverPhoto } : {}),
    ...(closingPhoto ? { closingPhoto } : {}),
  });
}

export function buildPuckConfig(
  components: readonly LibraryComponent[],
  environment: EditorEnvironment,
): Config {
  const context: RenderContext = {
    assetBaseUrl: environment.assetBaseUrl,
    guestName: PREVIEW_GUEST_NAME,
  };

  const entries = components.map((component): [string, ComponentConfig] => [
    component.key,
    {
      label: component.label,
      defaultProps: component.defaultProps,
      fields: toPuckFields(component.fields, environment),
      render: (props) => (
        <EditorBlock
          type={component.type}
          label={component.label}
          props={props}
          context={context}
        />
      ),
    },
  ]);

  return {
    components: Object.fromEntries(entries),
    // The theme on the root is edited in the "Desain", "Cover" and "Header" panels.
    root: {
      fields: {},
      defaultProps: DEFAULT_THEME,
      render: ({
        children,
        ...props
      }: { children: ReactNode } & Record<string, unknown>) => {
        const parsed = themeSchema.safeParse(props);
        const theme = parsed.success ? parsed.data : DEFAULT_THEME;
        return (
          <ThemeRoot theme={theme}>
            <HiddenBlocksStyle ids={theme.hiddenBlocks} />
            {children}
          </ThemeRoot>
        );
      },
    },
  };
}
