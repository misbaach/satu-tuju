import type { ImportProblem } from "@/domain/guest/guest-import";
import {
  MAX_GROUP_NAME_LENGTH,
  MAX_GUEST_NAME_LENGTH,
  MAX_IMPORT_ROWS,
} from "@/domain/guest/guest-rules";

export const IMPORT_PROBLEM_LABELS: Readonly<Record<ImportProblem, string>> = {
  missing_name: "nama kosong",
  name_too_long: `nama lebih dari ${MAX_GUEST_NAME_LENGTH} karakter`,
  group_too_long: `grup lebih dari ${MAX_GROUP_NAME_LENGTH} karakter`,
  invalid_phone: "nomor HP tidak valid",
  invalid_email: "email tidak valid",
  text_too_long: "deskripsi atau no. urut terlalu panjang",
  duplicate_phone: "nomor HP sudah ada (dilewati)",
};

export const IMPORT_TRUNCATED_MESSAGE = `Hanya ${MAX_IMPORT_ROWS} baris pertama yang diproses. Impor sisanya secara terpisah.`;
