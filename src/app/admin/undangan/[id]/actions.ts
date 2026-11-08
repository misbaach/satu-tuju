"use server";

import { refresh } from "next/cache";
import type { FormActionState } from "@/app/_shared/action-state";
import { readBriefFromForm } from "@/app/_shared/brief-form-data";
import { readFormText } from "@/app/_shared/form-data";
import { requireAdmin } from "@/composition/auth";
import { getProductionService } from "@/composition/production";
import { BRIEF_PARTS } from "@/domain/invitation/apply-brief";

export type TeamActionState = FormActionState;

const NOT_FOUND = {
  result: { ok: false, message: "Undangan tidak ditemukan." },
} as const;

/** "Data customer": the brief the team received, filled in from the admin console. */
export async function saveBriefAction(
  _previous: TeamActionState,
  formData: FormData,
): Promise<TeamActionState> {
  const admin = await requireAdmin();
  const invitationId = readFormText(formData, "invitationId");
  const service = await getProductionService("mutation");
  const current = await service.get(admin, invitationId);
  if (!current) {
    return NOT_FOUND;
  }
  const outcome = await service.saveBriefAsTeam(
    admin,
    invitationId,
    readBriefFromForm(formData, current.briefInput),
  );
  switch (outcome.kind) {
    case "saved":
      refresh();
      return { result: { ok: true, message: "Data customer tersimpan." } };
    case "invalid":
      return {
        result: { ok: false, message: "Periksa isian yang ditandai." },
        fieldErrors: outcome.fieldErrors,
      };
    case "rejected":
      return { result: { ok: false, message: outcome.message } };
    case "not_found":
      return NOT_FOUND;
  }
}

/** "Isi otomatis dari data customer": fills the theme's blocks in the draft. */
export async function applyBriefAction(
  _previous: TeamActionState,
  formData: FormData,
): Promise<TeamActionState> {
  const admin = await requireAdmin();
  const service = await getProductionService("mutation");
  const outcome = await service.applyBrief(
    admin,
    readFormText(formData, "invitationId"),
  );
  switch (outcome.kind) {
    case "applied":
      return {
        result: {
          ok: true,
          message: `Terisi: ${outcome.filled.map((part) => BRIEF_PARTS[part]).join(", ")}. Rapikan di editor.`,
        },
      };
    case "rejected":
      return { result: { ok: false, message: outcome.message } };
    case "not_found":
      return NOT_FOUND;
  }
}
