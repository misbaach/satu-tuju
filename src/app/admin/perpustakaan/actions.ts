"use server";

import { redirect } from "next/navigation";
import { readFormText } from "@/app/_shared/form-data";
import { requireAdmin } from "@/composition/auth";
import { expireCatalog, getLibraryAdminService } from "@/composition/library";
import { adminLibraryItemPath, adminLibraryPath } from "@/config/routes";
import { type LibraryFormState, readLibraryForm } from "./form-state";

export async function saveLibraryItemAction(
  previous: LibraryFormState,
  formData: FormData,
): Promise<LibraryFormState> {
  const admin = await requireAdmin();
  const kind =
    readFormText(formData, "kind") === "theme" ? "theme" : "component";
  const id = readFormText(formData, "id") || null;
  const values = readLibraryForm(formData);

  const service = await getLibraryAdminService("mutation");
  const outcome = await service.save(admin, kind, id, values);
  switch (outcome.kind) {
    case "invalid":
      return { values, fieldErrors: outcome.fieldErrors };
    case "not_found":
      return {
        ...previous,
        values,
        message: { ok: false, text: "Item tidak ditemukan." },
      };
    case "saved":
      expireCatalog();
      if (!id) {
        return redirect(adminLibraryItemPath(outcome.id));
      }
      return {
        values: outcome.deactivated ? { ...values, isActive: false } : values,
        fieldErrors: {},
        message: outcome.deactivated
          ? {
              ok: false,
              text: "Tersimpan, tetapi dinonaktifkan: kode ini belum punya renderer di aplikasi.",
            }
          : {
              ok: true,
              text: "Tersimpan. Editor dan galeri langsung memakai versi ini.",
            },
      };
  }
}

export async function deleteThemeAction(formData: FormData): Promise<never> {
  const admin = await requireAdmin();
  const service = await getLibraryAdminService("mutation");
  await service.deleteTheme(admin, readFormText(formData, "id"));
  expireCatalog();
  return redirect(adminLibraryPath("theme"));
}
