import { describe, expect, it, vi } from "vitest";
import {
  buildEnvelope,
  createLimiter,
  createSentryReporter,
  parseDsn,
  parseStack,
  scrubPath,
  scrubText,
} from "./sentry";

const DSN = "https://abc123@o42.ingest.sentry.io/4507";

describe("parseDsn", () => {
  it("finds the key and the envelope endpoint", () => {
    expect(parseDsn(DSN)).toEqual({
      publicKey: "abc123",
      envelopeUrl: "https://o42.ingest.sentry.io/api/4507/envelope/",
      dsn: DSN,
    });
  });

  it("keeps a path prefix (self-hosted)", () => {
    expect(parseDsn("https://k@sentry.example.com/sub/9")?.envelopeUrl).toBe(
      "https://sentry.example.com/sub/api/9/envelope/",
    );
  });

  it("rejects what is not a DSN", () => {
    expect(parseDsn("bukan dsn")).toBeNull();
    expect(parseDsn("https://o42.ingest.sentry.io/4507")).toBeNull();
    expect(parseDsn("http://k@o42.ingest.sentry.io/4507")).toBeNull();
    expect(parseDsn("http://k@localhost:9000/1")?.envelopeUrl).toBe(
      "http://localhost:9000/api/1/envelope/",
    );
    expect(parseDsn("https://k@o42.ingest.sentry.io/")).toBeNull();
  });
});

describe("scrubbing", () => {
  it("masks e-mail addresses and phone numbers", () => {
    expect(
      scrubText(
        "Gagal kirim ke rina@mail.com, WA 0812-3456-7890 / +62 812 3456 789",
      ),
    ).toBe("Gagal kirim ke [email], WA [nomor] / [nomor]");
    expect(scrubText("Order 123456 tidak ditemukan")).toBe(
      "Order 123456 tidak ditemukan",
    );
  });

  it("cuts the query and the guest token from paths", () => {
    expect(scrubPath("/u/andi-ani/Tok3nRahasia?to=Pak%20RT")).toBe(
      "/u/andi-ani/[token]",
    );
    expect(scrubPath("/u/andi-ani?to=Bu%20Rina")).toBe("/u/andi-ani");
    expect(scrubPath("/admin/pesanan?q=rina@mail.com")).toBe("/admin/pesanan");
  });
});

describe("parseStack", () => {
  it("reads V8 and Safari frames, oldest first", () => {
    const frames = parseStack(
      [
        "TypeError: x is undefined",
        "    at render (/var/task/.next/server/chunks/a.js:10:5)",
        "    at /var/task/node_modules/react/index.js:1:2",
        "submit@https://satutuju.netlify.app/u/andi/Tok3n:3:4",
      ].join("\n"),
    );
    expect(frames).toEqual([
      {
        function: "submit",
        filename: "https://satutuju.netlify.app/u/andi/Tok3n",
        lineno: 3,
        colno: 4,
        in_app: true,
      },
      {
        filename: "/var/task/node_modules/react/index.js",
        lineno: 1,
        colno: 2,
        in_app: false,
      },
      {
        function: "render",
        filename: "/var/task/.next/server/chunks/a.js",
        lineno: 10,
        colno: 5,
        in_app: true,
      },
    ]);
    expect(parseStack(undefined)).toEqual([]);
  });
});

describe("buildEnvelope", () => {
  it("is one event with scrubbed details and no request headers", () => {
    const dsn = parseDsn(DSN);
    if (!dsn) throw new Error("dsn");
    const lines = buildEnvelope(
      dsn,
      {
        source: "server",
        type: "Error",
        message: "Profil rina@mail.com tidak ada",
        route: "/u/[slug]/[token]",
        path: "/u/andi-ani/Tok3n?to=Rina",
        tags: { method: "GET", digest: "123", empty: undefined },
      },
      { environment: "production", release: "abc" },
      new Date("2026-11-18T00:00:00Z"),
    ).split("\n");
    expect(lines).toHaveLength(3);
    const [header, item, event] = lines.map((line) => JSON.parse(line));
    expect(header).toMatchObject({
      dsn: DSN,
      sent_at: "2026-11-18T00:00:00.000Z",
    });
    expect(item).toEqual({ type: "event" });
    expect(event).toMatchObject({
      event_id: header.event_id,
      platform: "node",
      environment: "production",
      release: "abc",
      transaction: "/u/[slug]/[token]",
      request: { url: "/u/andi-ani/[token]" },
      tags: { source: "server", method: "GET", digest: "123" },
      exception: {
        values: [{ type: "Error", value: "Profil [email] tidak ada" }],
      },
    });
    expect(event.request).not.toHaveProperty("headers");
    expect(event.tags).not.toHaveProperty("empty");
  });
});

describe("createLimiter", () => {
  it("sends the same error once a minute and caps the rest", () => {
    let now = 0;
    const allow = createLimiter(2, () => now);
    expect(allow("a")).toBe(true);
    expect(allow("a")).toBe(false);
    expect(allow("b")).toBe(true);
    expect(allow("c")).toBe(false);
    now = 60_000;
    expect(allow("a")).toBe(true);
  });
});

describe("createSentryReporter", () => {
  const dsn = parseDsn(DSN);
  if (!dsn) throw new Error("dsn");
  const report = {
    source: "browser" as const,
    type: "TypeError",
    message: "boom",
  };

  it("posts the envelope with the key", async () => {
    const send = vi.fn(async () => new Response(null));
    await createSentryReporter(dsn, { environment: "test" }, send)(report);
    expect(send).toHaveBeenCalledOnce();
    const [url, init] = send.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(dsn.envelopeUrl);
    expect(new Headers(init.headers).get("X-Sentry-Auth")).toContain(
      "sentry_key=abc123",
    );
  });

  it("never throws when Sentry cannot be reached", async () => {
    const send = vi.fn(async () => {
      throw new Error("offline");
    });
    await expect(
      createSentryReporter(dsn, { environment: "test" }, send)(report),
    ).resolves.toBeUndefined();
  });
});
