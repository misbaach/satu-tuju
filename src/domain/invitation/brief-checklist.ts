/**
 * What the customer sends the team over WhatsApp, so the team can fill in "Data undangan".
 * The same list is shown on the status page and pre-filled in the chat message.
 */
export function briefChecklist(options: {
  readonly includesPhotos: boolean;
}): readonly string[] {
  return [
    "Nama lengkap & nama panggilan kedua mempelai",
    "Nama orang tua kedua mempelai",
    "Hari, tanggal, jam, dan alamat setiap acara (akad, resepsi)",
    ...(options.includesPhotos ? ["Foto mempelai dan foto galeri"] : []),
    "Rekening atau alamat untuk hadiah (opsional)",
    "Lagu pilihan (opsional)",
  ];
}
