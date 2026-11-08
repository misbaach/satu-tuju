export default function InvitationNotFound() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-paper px-6 text-center">
      <div className="max-w-sm space-y-2">
        <h1 className="text-xl font-semibold text-ink">
          Undangan tidak ditemukan
        </h1>
        <p className="text-ink-soft">
          Pastikan link yang kamu buka sama persis dengan yang dikirimkan
          kepadamu.
        </p>
      </div>
    </main>
  );
}
