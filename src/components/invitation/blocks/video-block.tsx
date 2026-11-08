import type { BlockProps } from "@/domain/invitation/block-schemas";
import { youTubeId, youTubeThumbnail } from "@/domain/invitation/youtube";
import { Section, SectionTitle } from "../section";

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

/**
 * A YouTube video that costs nothing until played: the frame first shows only the
 * thumbnail (srcdoc), and tapping it loads the real player inside the same frame. No
 * script is added to the guest page.
 */
function LiteYouTube({
  videoId,
  title,
}: {
  readonly videoId: string;
  readonly title: string;
}) {
  const embed = `https://www.youtube-nocookie.com/embed/${videoId}`;
  const label = escapeHtml(title ? `Putar ${title}` : "Putar video");
  const poster = `<style>*{margin:0;padding:0}html,body{height:100%;background:#000}a{position:relative;display:block;height:100%}img{width:100%;height:100%;object-fit:cover}span{position:absolute;inset:0;margin:auto;width:68px;height:48px;border-radius:14px;background:rgba(0,0,0,.72);color:#fff;font:28px/48px system-ui,sans-serif;text-align:center}</style><a href="${embed}?autoplay=1" aria-label="${label}"><img src="${youTubeThumbnail(videoId)}" alt="" loading="lazy"><span aria-hidden="true">&#9654;</span></a>`;
  return (
    <iframe
      title={title || "Video"}
      src={embed}
      srcDoc={poster}
      loading="lazy"
      allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture"
      allowFullScreen
      className="aspect-video w-full rounded-xl border-0"
    />
  );
}

export function VideoBlock({ props }: { readonly props: BlockProps<"video"> }) {
  return (
    <Section className="space-y-4">
      <SectionTitle>{props.title}</SectionTitle>
      {props.intro ? (
        <p className="mx-auto max-w-md text-sm whitespace-pre-line">
          {props.intro}
        </p>
      ) : null}
      <ul className="space-y-4">
        {props.videos.map((video) => {
          const videoId = youTubeId(video.url);
          return videoId ? (
            <li key={`${videoId}-${video.title}`} className="space-y-2">
              <LiteYouTube videoId={videoId} title={video.title} />
              {video.title ? (
                <p className="inv-heading text-lg">{video.title}</p>
              ) : null}
            </li>
          ) : null;
        })}
      </ul>
    </Section>
  );
}
