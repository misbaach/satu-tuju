import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { libraryItemProblem } from "@/application/library/library-admin-service";
import { BUTTON_CLASSES } from "@/components/ui/button-styles";
import { FormAlert } from "@/components/ui/form-alert";
import { formatDateTime } from "@/components/ui/format";
import { ArrowLeftIcon } from "@/components/ui/icons";
import { requireAdmin } from "@/composition/auth";
import { getLibraryAdminService } from "@/composition/library";
import { adminLibraryPath } from "@/config/routes";
import { AdminPageHeader, Fact, Panel } from "../../admin-ui";
import { valuesFromRecord } from "../form-state";
import { LibraryItemForm } from "../library-item-form";
import { KIND_LABELS, PROBLEM_LABELS } from "../library-labels";

export const metadata: Metadata = { title: "Ubah Perpustakaan" };

/** Blocking render (see src/app/u/[slug]/page.tsx): the data is fast, a streamed fallback is not. */
export const instant = false;

type Props = PageProps<"/admin/perpustakaan/[id]">;

export default function LibraryItemPage({ params }: Props) {
  return <LibraryItem params={params} />;
}

async function LibraryItem({ params }: Pick<Props, "params">) {
  const [admin, { id }] = await Promise.all([requireAdmin(), params]);
  const service = await getLibraryAdminService("render");
  const record = await service.get(admin, id);
  if (!record) {
    notFound();
  }
  const problem = libraryItemProblem(record);
  return (
    <>
      <AdminPageHeader
        eyebrow={`${KIND_LABELS[record.kind]} · ${record.code}`}
        title={record.name}
        description={`Versi skema ${record.schemaVersion} · diubah ${formatDateTime(record.updatedAt)}`}
        actions={
          <Link
            href={adminLibraryPath(record.kind)}
            className={BUTTON_CLASSES.secondary}
          >
            <ArrowLeftIcon />
            Perpustakaan
          </Link>
        }
      />
      {problem ? (
        <div className="mb-5">
          <FormAlert tone="error">{PROBLEM_LABELS[problem]}</FormAlert>
        </div>
      ) : null}
      <LibraryItemForm
        kind={record.kind}
        id={record.id}
        initialState={{ values: valuesFromRecord(record), fieldErrors: {} }}
        details={
          <Panel title="Detail">
            <dl className="-my-1.5 divide-y divide-line">
              <Fact label="Jenis">{KIND_LABELS[record.kind]}</Fact>
              <Fact label="Kode">
                <code className="text-xs">{record.code}</code>
              </Fact>
              <Fact label="Versi skema">{record.schemaVersion}</Fact>
              <Fact label="Diubah">{formatDateTime(record.updatedAt)}</Fact>
            </dl>
          </Panel>
        }
      />
    </>
  );
}
