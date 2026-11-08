/** YouTube video ids are 11 characters of [A-Za-z0-9_-]. */
const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;

const HOSTS = new Set([
  "youtube.com",
  "www.youtube.com",
  "m.youtube.com",
  "music.youtube.com",
  "youtube-nocookie.com",
  "www.youtube-nocookie.com",
]);

/**
 * The video id from what a customer pastes: a youtu.be link, a watch / embed / shorts /
 * live link, or the bare id. Null for anything else.
 */
export function youTubeId(input: string): string | null {
  const text = input.trim();
  if (VIDEO_ID.test(text)) return text;
  let url: URL;
  try {
    url = new URL(text);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  const host = url.hostname.toLowerCase();
  if (host === "youtu.be") {
    const id = url.pathname.slice(1).split("/")[0] ?? "";
    return VIDEO_ID.test(id) ? id : null;
  }
  if (!HOSTS.has(host)) return null;
  const watched = url.searchParams.get("v");
  if (url.pathname === "/watch" && watched && VIDEO_ID.test(watched)) {
    return watched;
  }
  const [, kind, id] = url.pathname.split("/");
  return kind &&
    ["embed", "shorts", "live", "v"].includes(kind) &&
    id &&
    VIDEO_ID.test(id)
    ? id
    : null;
}

/** The still YouTube shows before playing; no API key or script needed. */
export function youTubeThumbnail(id: string): string {
  return `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
}
