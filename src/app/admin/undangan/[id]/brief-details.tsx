import { formatDateTime } from "@/components/ui/format";
import { PUBLIC_ASSET_BASE_URL } from "@/composition/assets";
import { formatBriefDate } from "@/domain/invitation/apply-brief";
import { assetUrl } from "@/domain/invitation/asset-url";
import type { InvitationBrief } from "@/domain/invitation/brief";
import { Fact, Panel } from "../../admin-ui";

function Person({
  title,
  person,
}: {
  readonly title: string;
  readonly person: InvitationBrief["groom"];
}) {
  return (
    <div className="space-y-1">
      <p className="text-xs font-semibold tracking-wide text-ink-soft uppercase">
        {title}
      </p>
      <p className="font-semibold text-ink">
        {person.fullName}{" "}
        <span className="font-normal text-ink-soft">({person.nickname})</span>
      </p>
      {person.parents ? (
        <p className="text-sm text-ink">{person.parents}</p>
      ) : null}
      {person.instagram ? (
        <p className="text-sm text-ink-soft">@{person.instagram}</p>
      ) : null}
    </div>
  );
}

export function BriefDetails({
  brief,
  submittedAt,
}: {
  readonly brief: InvitationBrief;
  readonly submittedAt: string | null;
}) {
  return (
    <div className="space-y-4">
      <Panel
        title="Mempelai"
        actions={
          submittedAt ? (
            <span className="text-xs text-ink-soft">
              Disimpan {formatDateTime(submittedAt)}
            </span>
          ) : null
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Person title="Pria" person={brief.groom} />
          <Person title="Wanita" person={brief.bride} />
        </div>
      </Panel>

      <Panel title={`Acara (${brief.events.length})`} flush>
        <ul className="divide-y divide-line">
          {brief.events.map((event) => (
            <li
              key={`${event.title}-${event.date}`}
              className="space-y-0.5 px-4 py-3"
            >
              <p className="font-semibold text-ink">{event.title}</p>
              <p className="text-sm text-ink">
                {formatBriefDate(event.date)} · {event.startTime}
                {event.endTime ? `–${event.endTime}` : ""} {event.timeZone}
              </p>
              <p className="text-sm text-ink">
                {event.venue}
                {event.address ? (
                  <span className="text-ink-soft"> — {event.address}</span>
                ) : null}
              </p>
              {event.mapsUrl ? (
                <a
                  href={event.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm text-ink underline underline-offset-4"
                >
                  Google Maps<span className="sr-only"> (tab baru)</span>
                </a>
              ) : null}
            </li>
          ))}
        </ul>
      </Panel>

      {brief.photos.length > 0 ? (
        <Panel title={`Foto (${brief.photos.length})`}>
          <ul className="grid grid-cols-3 gap-2 sm:grid-cols-6">
            {brief.photos.map((photo, index) => (
              <li key={photo.path}>
                <a
                  href={assetUrl(photo.path, PUBLIC_ASSET_BASE_URL)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {/* biome-ignore lint/performance/noImgElement: thumbnail of an uploaded Storage image */}
                  <img
                    src={assetUrl(photo.path, PUBLIC_ASSET_BASE_URL)}
                    alt={`Foto ${index + 1}`}
                    width={photo.width}
                    height={photo.height}
                    loading="lazy"
                    className="aspect-square w-full rounded-lg border-2 border-ink object-cover"
                  />
                </a>
              </li>
            ))}
          </ul>
        </Panel>
      ) : null}

      <Panel title="Cerita, hadiah & lainnya">
        <dl className="divide-y divide-line">
          <Fact label="Cerita">{brief.story || "—"}</Fact>
          <Fact label="Rekening">
            {brief.giftAccounts.length > 0
              ? brief.giftAccounts.map((account) => (
                  <span key={account.number} className="block">
                    {account.bank} {account.number} a.n. {account.holder}
                  </span>
                ))
              : "—"}
          </Fact>
          <Fact label="Alamat kado">{brief.giftAddress || "—"}</Fact>
          <Fact label="Lagu">{brief.music || "—"}</Fact>
          <Fact label="Catatan">{brief.notes || "—"}</Fact>
        </dl>
      </Panel>
    </div>
  );
}
