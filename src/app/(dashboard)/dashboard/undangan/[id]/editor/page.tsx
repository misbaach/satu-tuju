import type { Data } from "@puckeditor/core";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { firstSearchParam } from "@/app/_shared/search-params";
import type { EditorSession } from "@/application/editor/invitation-editor-service";
import { HomeIcon } from "@/components/ui/icons";
import { InvitationStepNav } from "@/components/workspace/invitation-steps";
import { PUBLIC_ASSET_BASE_URL } from "@/composition/assets";
import { requireProfile } from "@/composition/auth";
import { getEditorService, reportLibraryIssues } from "@/composition/editor";
import { toSiteUrl } from "@/composition/site";
import { adminInvitationPath, ROUTES, sharePath } from "@/config/routes";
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

/** "Beranda / Undangan / Atur Tampilan", then the team's steps for this invitation. */
function EditorHeader({ invitationId }: { readonly invitationId: string }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 border-b-2 border-ink bg-surface px-4">
      <nav aria-label="Lokasi" className="min-h-12 py-2">
        <ol className="flex items-center gap-2 text-sm">
          <li>
            <Link
              href={ROUTES.adminInvitations}
              aria-label="Antrean undangan"
              className="inline-flex size-11 items-center justify-center rounded-lg text-ink hover:bg-muted"
            >
              <HomeIcon />
            </Link>
          </li>
          <li aria-hidden="true" className="text-ink-soft">
            /
          </li>
          <li>
            <Link
              href={adminInvitationPath(invitationId)}
              className="inline-flex min-h-11 items-center text-ink-soft underline-offset-4 hover:text-ink hover:underline"
            >
              Undangan
            </Link>
          </li>
          <li aria-hidden="true" className="text-ink-soft">
            /
          </li>
          <li aria-current="page" className="font-semibold text-ink">
            Atur Tampilan
          </li>
        </ol>
      </nav>
      <div className="hidden lg:block">
        <InvitationStepNav invitationId={invitationId} current="content" />
      </div>
    </div>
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
  const service = await getEditorService("render");
  const session = await service.getSession(actor, id);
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

  return (
    <div className="flex h-dvh flex-col">
      <EditorHeader invitationId={invitation.id} />
      <div className="min-h-0 flex-1">
        <EditorClient
          invitationId={invitation.id}
          components={session.components}
          entitlements={session.entitlements}
          templates={session.themes}
          initialData={toPuckData(session.draftLayout)}
          assetBaseUrl={PUBLIC_ASSET_BASE_URL}
          canSaveAsTheme={session.canSaveAsTheme}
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
  );
}
