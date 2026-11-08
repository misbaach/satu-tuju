export default function Loading() {
  return (
    <div className="min-h-dvh bg-paper" aria-busy="true">
      <div className="flex h-14 items-center justify-between border-b border-line bg-surface px-4">
        <span className="h-4 w-24 animate-pulse rounded bg-muted" />
        <span className="h-4 w-32 animate-pulse rounded bg-muted" />
      </div>
      <div className="grid min-h-[calc(100dvh-3.5rem)] place-items-center px-6">
        <div className="w-full max-w-[320px] space-y-3 rounded-3xl border-2 border-ink bg-surface p-6 text-center">
          <span className="mx-auto block h-8 w-40 animate-pulse rounded bg-muted" />
          <span className="mx-auto block h-4 w-28 animate-pulse rounded bg-muted" />
          <span className="mx-auto block h-48 w-full animate-pulse rounded-xl bg-muted" />
        </div>
      </div>
    </div>
  );
}
