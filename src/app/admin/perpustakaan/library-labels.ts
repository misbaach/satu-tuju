import {
  firstSearchParam,
  type SearchParamValue,
} from "@/app/_shared/search-params";
import type { LibraryKind } from "@/application/library/library-admin-ports";
import type { LibraryItemProblem } from "@/application/library/library-admin-service";

export const KIND_LABELS: Readonly<Record<LibraryKind, string>> = {
  component: "Komponen",
  theme: "Tema",
};

export const PROBLEM_LABELS: Readonly<Record<LibraryItemProblem, string>> = {
  unknown_code: "Kode belum punya renderer (selalu nonaktif)",
  invalid_props_schema: "Skema properti rusak (tidak muncul di editor)",
  invalid_template: "Template tidak valid",
};

export function kindFromSearchParam(value: SearchParamValue): LibraryKind {
  return firstSearchParam(value) === "theme" ? "theme" : "component";
}
