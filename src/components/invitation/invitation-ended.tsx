/**
 * Shown instead of the invitation once its masa aktif is over. Plain on purpose: the
 * couple's theme and photos are no longer served.
 */
export function InvitationEnded() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-paper px-6 text-center text-ink">
      <div className="max-w-sm space-y-3">
        <p className="text-sm tracking-[0.3em] text-ink-soft uppercase">
          Undangan
        </p>
        <h1 className="font-display text-3xl">
          Masa aktif undangan sudah berakhir
        </h1>
        <p className="text-ink-soft">
          Terima kasih atas doa dan perhatiannya. Untuk mengaktifkan kembali,
          hubungi pemilik undangan.
        </p>
      </div>
    </main>
  );
}
