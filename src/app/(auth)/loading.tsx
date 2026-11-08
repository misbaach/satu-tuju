export default function Loading() {
  return (
    <div className="space-y-4" aria-busy="true">
      <span className="block h-6 w-32 animate-pulse rounded bg-muted" />
      <span className="block h-4 w-full animate-pulse rounded bg-muted" />
      <span className="block h-11 w-full animate-pulse rounded-lg bg-muted" />
      <span className="block h-11 w-full animate-pulse rounded-lg bg-muted" />
      <span className="block h-11 w-full animate-pulse rounded-lg bg-muted" />
    </div>
  );
}
