export default function Loading() {
  return (
    <div
      className="grid min-h-dvh place-items-center bg-paper px-6"
      aria-busy="true"
    >
      <div className="w-full max-w-xs space-y-3 text-center">
        <span className="mx-auto block h-10 w-48 animate-pulse rounded bg-muted" />
        <span className="mx-auto block h-4 w-32 animate-pulse rounded bg-muted" />
        <span className="mx-auto block h-4 w-40 animate-pulse rounded bg-muted" />
        <p className="pt-2 text-sm text-ink-soft">Memuat undangan…</p>
      </div>
    </div>
  );
}
