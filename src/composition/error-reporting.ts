import { z } from "zod";
import {
  createSentryReporter,
  type ErrorReport,
  type ErrorReporter,
  parseDsn,
  scrubPath,
  scrubText,
} from "@/infrastructure/error-reporting/sentry";
import { logError } from "@/infrastructure/logger";

/**
 * Errors are always logged (Netlify → Logs → Functions). With SENTRY_DSN set they also go to
 * Sentry, which groups them and e-mails on new ones. Without it (local, CI) nothing is sent.
 */
function createReporter(): ErrorReporter | null {
  const dsn = process.env.SENTRY_DSN ? parseDsn(process.env.SENTRY_DSN) : null;
  if (!dsn) return null;
  return createSentryReporter(dsn, {
    // Netlify sets CONTEXT: "production", "deploy-preview" or "branch-deploy".
    environment:
      process.env.SENTRY_ENVIRONMENT ??
      process.env.CONTEXT ??
      process.env.NODE_ENV ??
      "production",
    release: process.env.COMMIT_REF,
  });
}

const reporter = createReporter();

async function report(event: string, error: ErrorReport): Promise<void> {
  logError(event, {
    source: error.source,
    route: error.route,
    path: error.path ? scrubPath(error.path) : undefined,
    type: error.type,
    message: scrubText(error.message),
    ...error.tags,
  });
  await reporter?.(error);
}

function describe(error: unknown) {
  if (error instanceof Error) {
    const digest =
      "digest" in error && typeof error.digest === "string"
        ? error.digest
        : undefined;
    return {
      type: error.name,
      message: error.message,
      stack: error.stack,
      digest,
    };
  }
  return { type: "Error", message: String(error), stack: undefined };
}

/** From instrumentation.ts: anything a page, route handler, Server Action or the proxy threw. */
export async function reportServerError(
  error: unknown,
  request: { readonly path: string; readonly method: string },
  context: { readonly routePath: string; readonly routeType: string },
): Promise<void> {
  const { type, message, stack, digest } = describe(error);
  await report("server.request_error", {
    source: "server",
    type,
    message,
    stack,
    route: context.routePath,
    path: request.path,
    // The digest is the "Kode kesalahan" a customer sees, to find their error.
    tags: { method: request.method, routeType: context.routeType, digest },
  });
}

const clientErrorSchema = z.object({
  type: z.string().max(100).default("Error"),
  message: z.string().min(1).max(1000),
  stack: z.string().max(8000).optional(),
  path: z.string().max(500).optional(),
});

/** A browser error sent to /api/client-errors; false when the body is not one. */
export async function reportClientError(input: unknown): Promise<boolean> {
  const parsed = clientErrorSchema.safeParse(input);
  if (!parsed.success) return false;
  await report("browser.error", { source: "browser", ...parsed.data });
  return true;
}
