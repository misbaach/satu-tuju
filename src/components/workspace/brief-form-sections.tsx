"use client";

import { Field } from "@/components/ui/form-field";
import {
  BRIEF_LIMITS,
  EMPTY_EVENT,
  type InvitationBriefInput,
} from "@/domain/invitation/brief-limits";
import { CardHeader, type RequiredCounts } from "./brief-form-completeness";
import { hasErrorIn, hasErrorUnder } from "./brief-form-errors";
import {
  CARD,
  Checkbox,
  EventFields,
  type FieldErrors,
  FoldCard,
  GiftFields,
  PersonFields,
  SlotFold,
} from "./brief-form-fields";

/** The cards of the brief form, top to bottom. */

interface CardProps {
  readonly brief: InvitationBriefInput;
  readonly errors: FieldErrors;
}

/** The saved items plus one empty slot, up to the limit. */
function slots<T>(items: readonly T[], limit: number, empty: T): T[] {
  return Array.from(
    { length: Math.min(items.length + 1, limit) },
    (_, index) => items[index] ?? empty,
  );
}

export function eventSlots(brief: InvitationBriefInput) {
  return slots(brief.events, BRIEF_LIMITS.events, EMPTY_EVENT);
}

export function giftSlots(brief: InvitationBriefInput) {
  return slots(brief.giftAccounts, BRIEF_LIMITS.giftAccounts, {
    bank: "",
    number: "",
    holder: "",
  });
}

export function CoupleCard({
  brief,
  errors,
  counts,
}: CardProps & { readonly counts: RequiredCounts }) {
  return (
    <section
      id="section-couple-card"
      data-brief-section="couple"
      className={CARD}
    >
      <CardHeader title="Mempelai" count={counts.couple} />
      <div className="grid gap-6 @2xl:grid-cols-2">
        <PersonFields
          who="groom"
          title="Mempelai pria"
          person={brief.groom}
          errors={errors}
        />
        <PersonFields
          who="bride"
          title="Mempelai wanita"
          person={brief.bride}
          errors={errors}
        />
      </div>
      <div
        id="section-couple"
        className="scroll-mt-24 space-y-3 border-t border-line pt-5"
      >
        <h3 className="text-[15px] font-bold text-ink">
          Tampilan bagian mempelai
        </h3>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field
            label="Judul"
            name="coupleTitle"
            defaultValue={brief.couple.title}
          />
          <Field
            label="Sub-judul"
            name="coupleSubtitle"
            defaultValue={brief.couple.subtitle}
          />
        </div>
        <div className="flex flex-wrap gap-x-5">
          <Checkbox
            name="coupleBrideFirst"
            label="Nama mempelai wanita duluan"
            defaultChecked={brief.couple.brideFirst}
          />
          <Checkbox
            name="coupleShowPhotos"
            label="Tampilkan foto profil"
            defaultChecked={brief.couple.showPhotos}
          />
        </div>
      </div>
    </section>
  );
}

export function EventsCard({
  brief,
  errors,
  counts,
}: CardProps & { readonly counts: RequiredCounts }) {
  return (
    <section id="section-events" data-brief-section="events" className={CARD}>
      <CardHeader title="Acara" count={counts.events}>
        <p className="text-sm text-ink-soft">
          Minimal satu acara. Kolom bertanda{" "}
          <span className="text-danger">*</span> wajib diisi.
        </p>
      </CardHeader>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field
          label="Judul bagian acara"
          name="eventsSectionTitle"
          defaultValue={brief.eventsSection.title}
        />
        <Field
          label="Intro bagian acara"
          name="eventsSectionDescription"
          defaultValue={brief.eventsSection.description}
        />
      </div>
      <div className="space-y-3">
        {eventSlots(brief).map((event, index) => (
          <SlotFold
            key={`event-slot-${index + 1}`}
            label={`Acara ${index + 1}`}
            name={event.title}
            open={index === 0 || hasErrorUnder(errors, `events.${index}.`)}
            highlight
            remove={{ name: `event-${index}-remove`, label: "Hapus acara" }}
          >
            <EventFields
              index={index}
              event={event}
              errors={errors}
              required={index === 0}
            />
          </SlotFold>
        ))}
      </div>
    </section>
  );
}

export function RsvpCard({ brief }: Pick<CardProps, "brief">) {
  return (
    <section id="section-rsvp" data-brief-section="rsvp" className={CARD}>
      <CardHeader title="RSVP" />
      <div className="grid items-end gap-3 sm:grid-cols-2">
        <Field
          label="Jumlah maksimal orang"
          name="rsvpMaxPax"
          type="number"
          min={1}
          max={10}
          defaultValue={brief.rsvp.maxPax}
        />
        <Checkbox
          name="rsvpShow"
          label="Tampilkan RSVP"
          defaultChecked={brief.rsvp.show}
        />
      </div>
    </section>
  );
}

export function GiftsCard({ brief, errors }: CardProps) {
  return (
    <section id="section-gifts" data-brief-section="gifts" className={CARD}>
      <CardHeader title="Hadiah" />
      <div className="space-y-3">
        {giftSlots(brief).map((account, index) => (
          <SlotFold
            key={`gift-slot-${index + 1}`}
            label={`Rekening ${index + 1}`}
            name={account.bank}
            open={
              index === 0 ||
              Boolean(account.bank) ||
              hasErrorUnder(errors, `giftAccounts.${index}.`)
            }
            remove={{ name: `gift-${index}-remove`, label: "Hapus rekening" }}
          >
            <GiftFields index={index} account={account} errors={errors} />
          </SlotFold>
        ))}
      </div>
      <p className="text-sm text-ink-soft">
        Rekening berikutnya muncul setelah yang ini disimpan.
      </p>
      <Field
        label="Alamat hadiah"
        name="giftAddress"
        multiline
        rows={2}
        defaultValue={brief.giftAddress}
      />
    </section>
  );
}

function videoLines(brief: InvitationBriefInput): string {
  return brief.videos.items
    .map((video) => (video.title ? `${video.title} | ${video.url}` : video.url))
    .join("\n");
}

/** Videos the package does not include: kept as they are, so saving never erases them. */
function KeptVideos({ brief }: Pick<CardProps, "brief">) {
  return (
    <>
      {brief.videos.show ? (
        <input type="hidden" name="videosShow" value="on" />
      ) : null}
      <input type="hidden" name="videosTitle" value={brief.videos.title} />
      <input
        type="hidden"
        name="videosDescription"
        value={brief.videos.description}
      />
      <input type="hidden" name="videosItems" value={videoLines(brief)} />
    </>
  );
}

function VideoFields({ brief, errors }: CardProps) {
  const videoError = Object.entries(errors).find(([key]) =>
    key.startsWith("videos."),
  )?.[1];
  return (
    <section className="space-y-3">
      <h3 className="font-semibold text-ink">Video</h3>
      <Checkbox
        name="videosShow"
        label="Tampilkan video"
        defaultChecked={brief.videos.show}
      />
      <div className="grid gap-3 sm:grid-cols-2">
        <Field
          label="Judul video"
          name="videosTitle"
          defaultValue={brief.videos.title}
        />
        <Field
          label="Intro video"
          name="videosDescription"
          multiline
          rows={2}
          defaultValue={brief.videos.description}
        />
      </div>
      <Field
        label="Daftar video (satu per baris: Judul | URL YouTube)"
        name="videosItems"
        multiline
        rows={4}
        defaultValue={videoLines(brief)}
        placeholder={"Prewedding | https://youtu.be/xxxxxxxxxxx"}
        error={videoError}
      />
    </section>
  );
}

export function AdvancedCard({
  brief,
  errors,
  videos,
}: CardProps & {
  /** "Galeri video" is in the package (Medium, Pro). */
  readonly videos: boolean;
}) {
  return (
    <FoldCard
      id="section-advanced"
      section="advanced"
      title="Tampilan, galeri & ucapan"
      open={hasErrorIn(errors, "section-advanced")}
      className="space-y-5"
    >
      <section className="space-y-3">
        <h3 className="font-semibold text-ink">Sampul</h3>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field
            label="Judul sampul"
            name="coverTitle"
            defaultValue={brief.cover.title}
          />
          <Field
            label="Teks atas"
            name="coverTopText"
            defaultValue={brief.cover.topText}
          />
          <Field
            label="Teks bawah"
            name="coverBottomText"
            defaultValue={brief.cover.bottomText}
          />
        </div>
        <Checkbox
          name="coverShowLogo"
          label="Tampilkan logo"
          defaultChecked={brief.cover.showLogo}
        />
      </section>

      <section className="space-y-3">
        <h3 className="font-semibold text-ink">Layar pembuka</h3>
        <Checkbox
          name="openingShow"
          label="Tampilkan layar buka undangan"
          defaultChecked={brief.opening.show}
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <Field
            label="Judul pembuka"
            name="openingTitle"
            defaultValue={brief.opening.title}
          />
          <Field
            label="Sapaan tamu"
            name="openingGreeting"
            defaultValue={brief.opening.greeting}
          />
          <Field
            label="Teks tombol"
            name="openingButtonText"
            defaultValue={brief.opening.buttonText}
            error={errors["opening.buttonText"]}
          />
        </div>
        <Checkbox
          name="openingShowGuestName"
          label="Tampilkan nama tamu"
          defaultChecked={brief.opening.showGuestName}
        />
      </section>

      <section className="space-y-3">
        <h3 className="font-semibold text-ink">Galeri</h3>
        <Checkbox
          name="galleryShow"
          label="Tampilkan galeri"
          defaultChecked={brief.gallery.show}
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <Field
            label="Judul galeri"
            name="galleryTitle"
            defaultValue={brief.gallery.title}
          />
          <Field
            label="Intro galeri"
            name="galleryDescription"
            multiline
            rows={2}
            defaultValue={brief.gallery.description}
          />
        </div>
      </section>

      {videos ? (
        <VideoFields brief={brief} errors={errors} />
      ) : (
        <KeptVideos brief={brief} />
      )}

      <section className="space-y-3">
        <h3 className="font-semibold text-ink">Ucapan</h3>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field
            label="Judul ucapan"
            name="wishesTitle"
            defaultValue={brief.wishes.title}
          />
          <Field
            label="Intro ucapan"
            name="wishesDescription"
            multiline
            rows={2}
            defaultValue={brief.wishes.description}
          />
        </div>
      </section>

      <section className="space-y-3">
        <h3 className="font-semibold text-ink">Pertanyaan RSVP</h3>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field
            label="Pertanyaan"
            name="rsvpQuestion"
            defaultValue={brief.rsvp.question}
          />
          <Field
            label="Teks tombol hadir"
            name="rsvpAttendLabel"
            defaultValue={brief.rsvp.attendLabel}
            error={errors["rsvp.attendLabel"]}
          />
          <Field
            label="Teks tombol tidak hadir"
            name="rsvpDeclineLabel"
            defaultValue={brief.rsvp.declineLabel}
            error={errors["rsvp.declineLabel"]}
          />
        </div>
        <Checkbox
          name="rsvpShowEventChoice"
          label="Tampilkan pilihan acara"
          defaultChecked={brief.rsvp.showEventChoice}
        />
      </section>

      <p className="text-xs text-ink-soft">
        Foto sampul, foto galeri, dan dresscode tetap memakai data yang sudah
        ada.
      </p>
    </FoldCard>
  );
}

export function OtherCard({
  brief,
  errors,
  loveStory,
}: CardProps & {
  /** "Love Story" is in the package. */
  readonly loveStory: boolean;
}) {
  return (
    <FoldCard
      id="section-other"
      section="other"
      title={`Lainnya: lagu, catatan${loveStory ? ", love story" : ""}`}
      open={hasErrorIn(errors, "section-other")}
    >
      {loveStory ? (
        <Field
          label="Cerita (Love Story)"
          name="story"
          multiline
          rows={4}
          defaultValue={brief.story}
        />
      ) : (
        // Love Story is not in the package: kept as it is, never erased by a save.
        <input type="hidden" name="story" value={brief.story} />
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <Field
          label="Lagu (judul / catatan)"
          name="music"
          defaultValue={brief.music}
        />
        <Field label="Catatan" name="notes" defaultValue={brief.notes} />
      </div>
    </FoldCard>
  );
}
