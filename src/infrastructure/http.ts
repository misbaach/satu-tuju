/** Upper bounds per kind of request, so a slow upstream fails instead of hanging. */
export const REQUEST_TIMEOUTS_MS = {
  /** Anonymous guest pages: fail fast and show the error page. */
  publicRead: 5_000,
  /**
   * Signed-in page data read inside "use cache: private" loaders, which also run when a
   * link is prefetched. Next.js fails a cache fill after 54 s, and the loaders make up to
   * 4 calls one after another (measured on the guest page): 4 × 10 s stays under it,
   * while 15 s let a slow database trip that limit. 5 s was too tight: on a busy local
   * stack single reads took up to 7 s (p99 0.6 s).
   */
  privateRead: 10_000,
  /** Signed-in actions (sign-up hashing, imports): waiting beats failing half-way. */
  userAction: 15_000,
} as const;

/** Set SUPABASE_TIMING_LOG=1 to log every upstream call (method, path, status, duration). */
const LOG_TIMINGS = process.env.SUPABASE_TIMING_LOG === "1";

function logTiming(
  input: RequestInfo | URL,
  init: RequestInit | undefined,
  status: number | "error",
  startedAt: number,
) {
  const url = new URL(input instanceof Request ? input.url : input.toString());
  // Written straight to stdout: production builds strip console.* (next.config.ts).
  process.stdout.write(
    `${JSON.stringify({
      level: "info",
      event: "http.timing",
      at: Date.now(),
      method: init?.method ?? "GET",
      path: url.pathname,
      status,
      ms: Math.round(performance.now() - startedAt),
    })}\n`,
  );
}

export function createFetchWithTimeout(timeoutMs: number): typeof fetch {
  return async (input, init) => {
    const timeout = AbortSignal.timeout(timeoutMs);
    const signal = init?.signal
      ? AbortSignal.any([init.signal, timeout])
      : timeout;
    if (!LOG_TIMINGS) {
      return fetch(input, { ...init, signal });
    }
    const startedAt = performance.now();
    try {
      const response = await fetch(input, { ...init, signal });
      logTiming(input, init, response.status, startedAt);
      return response;
    } catch (error) {
      logTiming(input, init, "error", startedAt);
      throw error;
    }
  };
}
