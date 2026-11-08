import type { Metadata } from "next";
import Link from "next/link";
import { BUTTON_CLASSES } from "@/components/ui/button-styles";
import { ArrowLeftIcon } from "@/components/ui/icons";
import { requireAdmin } from "@/composition/auth";
import { adminLibraryPath, LIBRARY_KIND_PARAM } from "@/config/routes";
import { AdminPageHeader } from "../../admin-ui";
import { EMPTY_LIBRARY_VALUES } from "../form-state";
import { LibraryItemForm } from "../library-item-form";
import { KIND_LABELS, kindFromSearchParam } from "../library-labels";

export const metadata: Metadata = { title: "Tambah ke Perpustakaan" };

/** Blocking render (see src/app/u/[slug]/page.tsx): the data is fast, a streamed fallback is not. */
export const instant = false;

type Props = PageProps<"/admin/perpustakaan/baru">;

export default function NewLibraryItemPage({ searchParams }: Props) {
  return <NewLibraryItem searchParams={searchParams} />;
}

async function NewLibraryItem({ searchParams }: Pick<Props, "searchParams">) {
  const [, query] = await Promise.all([requireAdmin(), searchParams]);
  const kind = kindFromSearchParam(query[LIBRARY_KIND_PARAM]);
  return (
    <>
      <AdminPageHeader
        title={`Tambah ${KIND_LABELS[kind].toLowerCase()}`}
        description={
          kind === "component"
            ? "Pakai kode renderer yang sudah ada (mis. cover) untuk membuat varian baru dengan isi awal atau label berbeda."
            : "Lebih cepat: racik undangan di editor, lalu pakai “Simpan sebagai tema”."
        }
        actions={
          <Link
            href={adminLibraryPath(kind)}
            className={BUTTON_CLASSES.secondary}
          >
            <ArrowLeftIcon />
            Perpustakaan
          </Link>
        }
      />
      <LibraryItemForm
        kind={kind}
        id={null}
        initialState={{ values: EMPTY_LIBRARY_VALUES, fieldErrors: {} }}
      />
    </>
  );
}
