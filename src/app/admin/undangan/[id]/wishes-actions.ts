"use server";

import { readFormChecked, readFormText } from "@/app/_shared/form-data";
import type { WishAction } from "@/application/guest/wish-repository";
import { requireAdmin } from "@/composition/auth";
import { getWishService } from "@/composition/wishes";

export interface WishesActionState {
  readonly result?: { readonly ok: boolean; readonly message: string };
}

const NOT_FOUND: WishesActionState = {
  result: { ok: false, message: "Undangan tidak ditemukan." },
};

/** "Tinjau setiap ucapan sebelum ditampilkan". */
export async function saveWishModerationAction(
  _previous: WishesActionState,
  formData: FormData,
): Promise<WishesActionState> {
  const admin = await requireAdmin();
  const service = await getWishService("mutation");
  const saved = await service.setModerated(
    admin,
    readFormText(formData, "invitationId"),
    readFormChecked(formData, "moderated"),
  );
  if (!saved) return NOT_FOUND;
  return { result: { ok: true, message: "Pengaturan ucapan tersimpan." } };
}

/** "Tampilkan" or "Hapus" the ticked wishes. */
export async function moderateWishesAction(
  invitationId: string,
  action: WishAction,
  ids: readonly string[],
): Promise<WishesActionState> {
  const admin = await requireAdmin();
  const service = await getWishService("mutation");
  const outcome = await service.moderate(admin, invitationId, {
    action,
    ids: [...ids],
  });
  switch (outcome.kind) {
    case "done":
      return {
        result: {
          ok: true,
          message:
            action === "delete"
              ? `${outcome.count} ucapan dihapus.`
              : `${outcome.count} ucapan ditampilkan.`,
        },
      };
    case "invalid":
      return { result: { ok: false, message: outcome.message } };
    case "not_found":
      return NOT_FOUND;
  }
}
