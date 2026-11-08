"use server";

import { refresh } from "next/cache";
import type { FormActionState } from "@/app/_shared/action-state";
import { readBriefFromForm } from "@/app/_shared/brief-form-data";
import { readFormText } from "@/app/_shared/form-data";
import { requireCustomer } from "@/composition/auth";
import { getProductionService } from "@/composition/production";

const NOT_FOUND = {
  result: { ok: false, message: "Undangan tidak ditemukan." },
} as const;

export async function saveCustomerBriefAction(
  _previous: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const customer = await requireCustomer();
  const invitationId = readFormText(formData, "invitationId");
  const service = await getProductionService("mutation");
  const current = await service.get(customer, invitationId);
  if (!current) {
    return NOT_FOUND;
  }
  const outcome = await service.saveBriefAsCustomer(
    customer,
    invitationId,
    readBriefFromForm(formData, current.briefInput),
  );
  switch (outcome.kind) {
    case "saved":
      refresh();
      return { result: { ok: true, message: "Data undangan tersimpan." } };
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
