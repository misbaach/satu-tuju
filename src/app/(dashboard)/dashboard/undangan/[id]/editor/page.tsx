import type { Data } from "@puckeditor/core";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { firstSearchParam } from "@/app/_shared/search-params";
import type { EditorSession } from "@/application/editor/invitation-editor-service";
import { uiSans } from "@/components/app/ui-font";
import { buttonClass } from "@/components/ui/button-styles";
import { ToastProvider } from "@/components/ui/toast";
import { InvitationStepNav } from "@/components/workspace/invitation-steps";
import { PUBLIC_ASSET_BASE_URL } from "@/composition/assets";
import { requireProfile } from "@/composition/auth";
import { getEditorService, reportLibraryIssues } from "@/composition/editor";
import { getProductionService } from "@/composition/production";
import { toSiteUrl } from "@/composition/site";
import { adminInvitationPath, sharePath } from "@/config/routes";
import { isAdmin } from "@/domain/account/profile";
import { INVITATION_PATH_PREFIX } from "@/domain/invitation/invitation-link";
import type { ProductionStatus } from "@/domain/invitation/production";
import { DEFAULT_THEME } from "@/domain/invitation/theme";
import { WorkspaceShell } from "../../../_shell/workspace-shell";
import { SlugForm } from "../slug-form";
import { EditorClient } from "./editor-client";
import { ThemePicker } from "./theme-picker";

export const metadata: Metadata = { title: "Editor Undangan" };

/** Blocking render (see src/app/u/[slug]/page.tsx): the data is fast, a streamed fallback is not. */
export const instant = false;

type Props = PageProps<"/dashboard/undangan/[id]/editor">;

/** Stored drafts are validated server-side; anything else starts as an empty page. */
function toPuckData(layout: unknown): Data {
  const candidate = layout as Partial<Data> | null;
  return {
    root: (candidate?.root ?? { props: DEFAULT_THEME }) as Data["root"],
    content: Array.isArray(candidate?.content) ? candidate.content : [],
  };
}

const REVIEW_STATUS: Readonly<Record<ProductionStatus, string>> = {
  awaiting_brief: "Data undangan belum diisi",
  in_production: "Draft belum dipublikasikan",
  awaiting_approval: "Siap dipublikasikan",
  revision_requested: "Perlu revisi",
  approved: "Sudah disetujui",
};

function publishStatusLabel(session: EditorSession): string {
  const { status } = session.invitation;
  if (status !== "approved") {
    return REVIEW_STATUS[status];
  }
  return session.hasUnpublishedChanges
    ? "Ada perubahan yang belum dipublikasikan"
    : "Sudah dipublikasikan";
}

/** Top bar, left: back to the invitation (named after the customer), then the steps. */
function EditorNavigation({
  invitationId,
  backLabel,
}: {
  readonly invitationId: string;
  readonly backLabel: string;
}) {
  return (
    <>
      <Link
        href={adminInvitationPath(invitationId)}
        className={`${buttonClass("secondary")} max-w-56 shrink-0`}
      >
        <span className="truncate">← {backLabel}</span>
      </Link>
      <div className="hidden min-w-0 xl:block">
        <InvitationStepNav invitationId={invitationId} current="content" />
      </div>
    </>
  );
}

/** "Data undangan belum diisi →": the editor fills blocks from that data. */
function BriefNotice({ invitationId }: { readonly invitationId: string }) {
  return (
    <Link
      href={adminInvitationPath(invitationId)}
      className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-brand-soft px-3 text-sm font-medium whitespace-nowrap text-brand-ink hover:underline hover:underline-offset-4"
    >
      <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
      Data undangan belum diisi →
    </Link>
  );
}

/**
 * Parts of the theme the package does not include ("Cerita Cinta" on Basic). The editor
 * leaves them out; this says so, instead of the section silently missing.
 */
function LeftOutNotice({ names }: { readonly names: readonly string[] }) {
  const list = names.join(", ");
  return (
    <p
      title={`${list} tidak termasuk paket undangan ini, jadi tidak ditampilkan.`}
      className="inline-flex min-h-9 max-w-80 items-center gap-1.5 rounded-full bg-muted px-3 text-sm text-ink-soft"
    >
      <span
        aria-hidden="true"
        className="size-1.5 shrink-0 rounded-full bg-current"
      />
      <span className="truncate">Tidak termasuk paket: {list}</span>
    </p>
  );
}

export default function EditorPage(props: Props) {
  return <Editor {...props} />;
}

async function Editor({ params, searchParams }: Props) {
  const [actor, { id }, query] = await Promise.all([
    requireProfile(),
    params,
    searchParams,
  ]);
  // Only the team works on invitations now.
  if (!isAdmin(actor)) {
    notFound();
  }
  const [service, production] = await Promise.all([
    getEditorService("render"),
    getProductionService("render"),
  ]);
  const [session, record] = await Promise.all([
    service.getSession(actor, id),
    production.get(actor, id),
  ]);
  if (!session) {
    notFound();
  }
  reportLibraryIssues(session.libraryIssues);
  const { invitation } = session;

  if (session.isDraftEmpty || firstSearchParam(query.tema) === "pilih") {
    return (
      <WorkspaceShell invitationId={invitation.id} current="content">
        <ThemePicker
          invitationId={invitation.id}
          themes={session.themes}
          replacesDraft={!session.isDraftEmpty}
        />
      </WorkspaceShell>
    );
  }

  const customer = record?.order.customer;
  const backLabel =
    (record?.brief
      ? `${record.brief.groom.nickname} & ${record.brief.bride.nickname}`
      : customer?.fullName || customer?.email) ?? "Undangan";

  // Full-screen, outside the app shell, so it brings its own bubbles (toasts) for
  // "Draft tersimpan", "Link undangan diperbarui" and the like.
  return (
    <ToastProvider>
      {/* Pinned to the window: the editor never scrolls away (no shifted header and
          empty band at the bottom), whatever else is on the page. */}
      <div
        data-ui="admin"
        className={`${uiSans.variable} fixed inset-0 flex flex-col bg-paper font-ui`}
      >
        <div className="min-h-0 flex-1">
          <EditorClient
            invitationId={invitation.id}
            components={session.components}
            entitlements={session.entitlements}
            templates={session.themes}
            initialData={toPuckData(session.draftLayout)}
            assetBaseUrl={PUBLIC_ASSET_BASE_URL}
            canSaveAsTheme={session.canSaveAsTheme}
            navigation={
              <EditorNavigation
                invitationId={invitation.id}
                backLabel={backLabel}
              />
            }
            notice={
              <>
                {invitation.status === "awaiting_brief" ? (
                  <BriefNotice invitationId={invitation.id} />
                ) : null}
                {session.leftOut.length > 0 ? (
                  <LeftOutNotice names={session.leftOut} />
                ) : null}
              </>
            }
            address={
              <SlugForm
                invitationId={invitation.id}
                slug={invitation.slug}
                linkPrefix={toSiteUrl(`${INVITATION_PATH_PREFIX}/`)}
              />
            }
            shareHref={sharePath(invitation.id)}
            publishStatus={publishStatusLabel(session)}
            publishLabel="Publikasikan"
          />
        </div>
      </div>
    </ToastProvider>
  );
}
