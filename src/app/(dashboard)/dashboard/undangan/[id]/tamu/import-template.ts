/** The example file of "Impor daftar tamu": the columns the import reads, with three guests. */
export const TEMPLATE_HEADER = [
  "Nomor urut",
  "Nama",
  "Deskripsi",
  "Kategori",
  "Email",
  "Nomor WhatsApp",
  "Grup",
];
export const TEMPLATE_ROWS = [
  ["B1", "Laila", "Teman SMA", "VVIP", "laila@gmail.com", "082198765432", ""],
  ["B2", "Sari", "", "VIP", "", "081312345678", "Keluarga"],
  ["B3", "Budi", "", "Regular", "", "", ""],
];

function cell(value: string): string {
  return /[",;\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value;
}

/** "Unduh contoh" as CSV text, with a BOM so Excel reads it as UTF-8. */
export function templateCsv(): string {
  const csv = [TEMPLATE_HEADER, ...TEMPLATE_ROWS]
    .map((row) => row.map(cell).join(","))
    .join("\r\n");
  return `﻿${csv}`;
}

/** "12.34 KB" below a megabyte, else "1.50 MB". */
export function formatBytes(bytes: number): string {
  return bytes < 1024 * 1024
    ? `${(bytes / 1024).toFixed(2)} KB`
    : `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
