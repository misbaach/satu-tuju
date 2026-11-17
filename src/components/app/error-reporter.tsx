"use client";

import { useEffect } from "react";

/**
 * Sends errors from the browser to /api/client-errors (logged, and to Sentry in production).
 * Errors that came from the server carry a digest and were already reported there.
 */

const ENDPOINT = "/api/client-errors";
/** Per page load: a loop of the same failure must not flood the report. */
const MAX_REPORTS = 5;
const sent = new Set<string>();

/** Not ours to fix: browser extensions, cross-origin scripts, a known Chrome warning. */
function isNoise(message: string, stack: string | undefined): boolean {
  return (
    message === "Script error." ||
    message.startsWith("ResizeObserver loop") ||
    /(chrome|moz|safari(-web)?)-extension:\/\//.test(stack ?? "")
  );
}

export function reportClientError(error: unknown): void {
  const isError = error instanceof Error;
  if (isError && "digest" in error && error.digest) return;
  const message = isError ? error.message : String(error);
  const stack = isError ? error.stack : undefined;
  if (!message || isNoise(message, stack)) return;
  if (sent.size >= MAX_REPORTS || sent.has(message)) return;
  sent.add(message);
  const body = JSON.stringify({
    type: isError ? error.name : "Error",
    message: message.slice(0, 1000),
    ...(stack ? { stack: stack.slice(0, 8000) } : {}),
    path: window.location.pathname,
  });
  try {
    if (!navigator.sendBeacon?.(ENDPOINT, body)) {
      void fetch(ENDPOINT, { method: "POST", body, keepalive: true });
    }
  } catch {
    // Reporting must never break the page.
  }
}

/** Uncaught errors and rejected promises anywhere on the page. */
export function ErrorReporter() {
  useEffect(() => {
    const onError = (event: ErrorEvent) =>
      reportClientError(event.error ?? event.message);
    const onRejection = (event: PromiseRejectionEvent) =>
      reportClientError(event.reason);
    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onRejection);
    return () => {
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onRejection);
    };
  }, []);
  return null;
}
