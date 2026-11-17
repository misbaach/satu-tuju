export default function Loading() {
  return (
    <div className="fixed inset-0 flex flex-col" aria-busy="true">
      <div className="flex min-h-12 items-center justify-between gap-4 border-b-2 border-ink bg-surface px-4 py-2">
        <span className="h-4 w-48 animate-pulse rounded bg-muted" />
        <span className="hidden h-8 w-56 animate-pulse rounded-full bg-muted sm:block" />
      </div>
      <div className="grid flex-1 place-items-center bg-paper">
        <span className="size-24 animate-pulse rounded-xl border-2 border-ink bg-muted" />
      </div>
    </div>
  );
}
