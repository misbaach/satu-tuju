export default function Loading() {
  return (
    <main className="page-shell space-y-6 py-12 sm:py-16" aria-busy="true">
      <span className="block h-9 w-64 animate-pulse rounded bg-muted" />
      <span className="block h-4 w-full max-w-xl animate-pulse rounded bg-muted" />
      <div className="grid gap-4 md:grid-cols-3">
        {["basic", "assisted", "premium"].map((key) => (
          <div key={key} className="nb-card space-y-4 p-6">
            <span className="block h-5 w-24 animate-pulse rounded bg-muted" />
            <span className="block h-7 w-32 animate-pulse rounded bg-muted" />
            <span className="block h-3 w-full animate-pulse rounded bg-muted" />
            <span className="block h-3 w-4/5 animate-pulse rounded bg-muted" />
            <span className="block h-3 w-3/5 animate-pulse rounded bg-muted" />
            <span className="block h-11 w-full animate-pulse rounded-lg bg-muted" />
          </div>
        ))}
      </div>
    </main>
  );
}
