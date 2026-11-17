/**
 * Sends errors to Sentry through its envelope API (https://develop.sentry.dev/sdk/envelopes/),
 * without the SDK: one small fetch, nothing added to the browser bundle or the build.
 *
 * Nothing personal leaves the app: no headers, cookies or IP addresses; query strings and
 * guest tokens are cut from URLs; e-mail addresses and phone numbers in messages are masked.
 */

export interface SentryDsn {
  readonly publicKey: string;
  /** https://<host>/api/<project>/envelope/ */
  readonly envelopeUrl: string;
  readonly dsn: string;
}

/** "https://<key>@<host>/<project>"; null when it is not a usable DSN. */
export function parseDsn(dsn: string): SentryDsn | null {
  try {
    const url = new URL(dsn);
    const segments = url.pathname.split("/").filter(Boolean);
    const project = segments.pop();
    // Plain http only to a server on this machine (trying it out locally).
    const local = url.hostname === "localhost" || url.hostname === "127.0.0.1";
    const secure =
      url.protocol === "https:" || (local && url.protocol === "http:");
    if (!secure || !url.username || !project) return null;
    const prefix = segments.length > 0 ? `/${segments.join("/")}` : "";
    return {
      publicKey: url.username,
      envelopeUrl: `${url.protocol}//${url.host}${prefix}/api/${project}/envelope/`,
      dsn,
    };
  } catch {
    return null;
  }
}

const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
/** Indonesian numbers as people write them: 08…, 628…, +62 8…, with spaces or dashes. */
const PHONE = /(?:\+?62[\s-]?|0)8[\d\s-]{7,14}\d/g;

/** Masks e-mail addresses and phone numbers (guests, customers) in free text. */
export function scrubText(text: string): string {
  return text.replace(EMAIL, "[email]").replace(PHONE, "[nomor]");
}

/**
 * A request path without what identifies a person: the query (?to=<guest name>, searches)
 * and the guest's token in a personal invitation link.
 */
export function scrubPath(path: string): string {
  const [pathname = ""] = path.split(/[?#]/);
  return pathname.replace(/^\/u\/([^/]+)\/[^/]+/, "/u/$1/[token]");
}

interface StackFrame {
  readonly function?: string;
  readonly filename: string;
  readonly lineno?: number;
  readonly colno?: number;
  readonly in_app: boolean;
}

/** V8 ("at fn (file:1:2)") and Firefox/Safari ("fn@file:1:2") stack lines, oldest first. */
export function parseStack(stack: string | undefined): StackFrame[] {
  if (!stack) return [];
  const frames: StackFrame[] = [];
  for (const line of stack.split("\n").slice(0, 50)) {
    const match =
      /^\s*at (?:(.+?) \()?(.+?):(\d+):(\d+)\)?$/.exec(line) ??
      /^\s*(.*?)@(.+?):(\d+):(\d+)$/.exec(line);
    if (!match) continue;
    const [, fn, file = "", lineno, colno] = match;
    const filename = scrubPath(file);
    frames.push({
      ...(fn ? { function: fn } : {}),
      filename,
      lineno: Number(lineno),
      colno: Number(colno),
      in_app: !filename.includes("node_modules"),
    });
  }
  return frames.reverse();
}

export interface ErrorReport {
  /** Error class, e.g. "TypeError". */
  readonly type: string;
  readonly message: string;
  readonly stack?: string;
  /** "server" (Next.js) or "browser". */
  readonly source: "server" | "browser";
  /** The route file, e.g. "/u/[slug]/[token]": groups errors by page. */
  readonly route?: string;
  /** The URL path; scrubbed before sending. */
  readonly path?: string;
  /** Searchable labels: method, routeType, digest, … (values are scrubbed). */
  readonly tags?: Readonly<Record<string, string | undefined>>;
}

export interface SentryOptions {
  readonly environment: string;
  readonly release?: string;
}

function eventId(): string {
  return crypto.randomUUID().replaceAll("-", "");
}

/** The envelope body for one error event. */
export function buildEnvelope(
  dsn: SentryDsn,
  report: ErrorReport,
  options: SentryOptions,
  now: Date = new Date(),
): string {
  const id = eventId();
  const frames = parseStack(report.stack);
  const labels: Record<string, string | undefined> = {
    source: report.source,
    ...report.tags,
  };
  const tags = Object.fromEntries(
    Object.entries(labels)
      .filter((entry): entry is [string, string] => Boolean(entry[1]))
      .map(([key, value]) => [key, scrubText(value).slice(0, 200)]),
  );
  const event = {
    event_id: id,
    timestamp: now.getTime() / 1000,
    platform: report.source === "server" ? "node" : "javascript",
    level: "error",
    environment: options.environment,
    ...(options.release ? { release: options.release } : {}),
    ...(report.route ? { transaction: report.route } : {}),
    tags,
    ...(report.path ? { request: { url: scrubPath(report.path) } } : {}),
    exception: {
      values: [
        {
          type: report.type.slice(0, 100) || "Error",
          value: scrubText(report.message).slice(0, 1000),
          ...(frames.length > 0 ? { stacktrace: { frames } } : {}),
        },
      ],
    },
  };
  return [
    JSON.stringify({ event_id: id, sent_at: now.toISOString(), dsn: dsn.dsn }),
    JSON.stringify({ type: "event" }),
    JSON.stringify(event),
  ].join("\n");
}

/**
 * At most `perMinute` reports, and the same error once a minute: a broken page opened by
 * hundreds of guests must not use up the free plan's monthly quota in an hour.
 */
export function createLimiter(perMinute = 20, now: () => number = Date.now) {
  let windowStart = 0;
  let sent = 0;
  const recent = new Map<string, number>();
  return (fingerprint: string): boolean => {
    const time = now();
    if (time - windowStart >= 60_000) {
      windowStart = time;
      sent = 0;
      recent.clear();
    }
    const last = recent.get(fingerprint);
    if (sent >= perMinute || (last !== undefined && time - last < 60_000)) {
      return false;
    }
    sent += 1;
    recent.set(fingerprint, time);
    return true;
  };
}

export type ErrorReporter = (report: ErrorReport) => Promise<void>;

/** Sends a report; never throws and gives up after two seconds. */
export function createSentryReporter(
  dsn: SentryDsn,
  options: SentryOptions,
  send: typeof fetch = fetch,
): ErrorReporter {
  const allow = createLimiter();
  return async (report) => {
    if (
      !allow(
        `${report.source}|${report.route}|${report.type}|${report.message}`,
      )
    ) {
      return;
    }
    try {
      await send(dsn.envelopeUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/x-sentry-envelope",
          "X-Sentry-Auth": `Sentry sentry_version=7, sentry_key=${dsn.publicKey}, sentry_client=satutuju/1.0`,
        },
        body: buildEnvelope(dsn, report, options),
        signal: AbortSignal.timeout(2000),
      });
    } catch {
      // Reporting must never break the page; the log line still has the error.
    }
  };
}
