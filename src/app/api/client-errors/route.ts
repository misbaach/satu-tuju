import { reportClientError } from "@/composition/error-reporting";

/** A browser error report is a few KB at most; anything bigger is not one of ours. */
const MAX_BODY_BYTES = 16_000;

/** The page that sent it is on this host (behind Netlify's proxy, the forwarded host). */
function isFromThisSite(request: Request): boolean {
  const origin = request.headers.get("origin");
  const host =
    request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (!origin || !host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

/**
 * Errors from guests' and customers' browsers (see components/app/error-reporter.tsx).
 * Only this site's pages may report, so another site cannot fill the error quota.
 */
export async function POST(request: Request): Promise<Response> {
  if (!isFromThisSite(request)) {
    return new Response(null, { status: 403 });
  }
  const length = Number(request.headers.get("content-length") ?? 0);
  if (length > MAX_BODY_BYTES) {
    return new Response(null, { status: 413 });
  }
  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) {
    return new Response(null, { status: 413 });
  }
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return new Response(null, { status: 400 });
  }
  return new Response(null, {
    status: (await reportClientError(body)) ? 204 : 400,
  });
}
