import { readFormChecked, readFormText } from "@/app/_shared/form-data";
import type { InvitationBriefInput } from "@/domain/invitation/brief-limits";

function readPerson(formData: FormData, who: "groom" | "bride") {
  return {
    nickname: readFormText(formData, `${who}Nickname`),
    fullName: readFormText(formData, `${who}FullName`),
    parents: readFormText(formData, `${who}Parents`),
    instagram: readFormText(formData, `${who}Instagram`),
    bio: readFormText(formData, `${who}Bio`),
    showParents: readFormChecked(formData, `${who}ShowParents`),
  };
}

function readEvents(formData: FormData): InvitationBriefInput["events"] {
  const count = Number(readFormText(formData, "eventCount")) || 0;
  const events: InvitationBriefInput["events"] = [];
  for (let index = 0; index < count; index += 1) {
    if (readFormChecked(formData, `event-${index}-remove`)) continue;
    const title = readFormText(formData, `event-${index}-title`);
    if (!title.trim()) continue;
    events.push({
      title,
      date: readFormText(formData, `event-${index}-date`),
      startTime: readFormText(formData, `event-${index}-startTime`),
      endTime: readFormText(formData, `event-${index}-endTime`),
      timeZone: readFormText(formData, `event-${index}-timeZone`) as
        | "WIB"
        | "WITA"
        | "WIT",
      venue: readFormText(formData, `event-${index}-venue`),
      address: readFormText(formData, `event-${index}-address`),
      mapsUrl: readFormText(formData, `event-${index}-mapsUrl`),
      description: readFormText(formData, `event-${index}-description`),
      main: readFormChecked(formData, `event-${index}-main`),
      private: readFormChecked(formData, `event-${index}-private`),
      icon: readFormText(
        formData,
        `event-${index}-icon`,
      ) as InvitationBriefInput["events"][number]["icon"],
    });
  }
  return events;
}

function readGifts(formData: FormData): InvitationBriefInput["giftAccounts"] {
  const count = Number(readFormText(formData, "giftCount")) || 0;
  const gifts: InvitationBriefInput["giftAccounts"] = [];
  for (let index = 0; index < count; index += 1) {
    if (readFormChecked(formData, `gift-${index}-remove`)) continue;
    const bank = readFormText(formData, `gift-${index}-bank`);
    const number = readFormText(formData, `gift-${index}-number`);
    const holder = readFormText(formData, `gift-${index}-holder`);
    if (!bank.trim() && !number.trim() && !holder.trim()) continue;
    gifts.push({ bank, number, holder });
  }
  return gifts;
}

/** "Judul | https://youtu.be/..." per line; a URL alone is accepted too. */
function readVideos(
  formData: FormData,
): InvitationBriefInput["videos"]["items"] {
  return readFormText(formData, "videosItems")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const parts = line.split("|");
      const first = parts[0]?.trim() ?? "";
      const rest = parts.slice(1).join("|").trim();
      return { title: rest ? first : "", url: rest || first };
    });
}

/** The brief form's fields, merged over the data already stored. */
export function readBriefFromForm(
  formData: FormData,
  base: InvitationBriefInput,
) {
  return {
    ...base,
    groom: { ...base.groom, ...readPerson(formData, "groom") },
    bride: { ...base.bride, ...readPerson(formData, "bride") },
    couple: {
      ...base.couple,
      title: readFormText(formData, "coupleTitle"),
      subtitle: readFormText(formData, "coupleSubtitle"),
      brideFirst: readFormChecked(formData, "coupleBrideFirst"),
      showPhotos: readFormChecked(formData, "coupleShowPhotos"),
    },
    eventsSection: {
      title: readFormText(formData, "eventsSectionTitle"),
      description: readFormText(formData, "eventsSectionDescription"),
    },
    events: readEvents(formData),
    rsvp: {
      ...base.rsvp,
      show: readFormChecked(formData, "rsvpShow"),
      maxPax: Number(readFormText(formData, "rsvpMaxPax")),
      question: readFormText(formData, "rsvpQuestion"),
      attendLabel: readFormText(formData, "rsvpAttendLabel"),
      declineLabel: readFormText(formData, "rsvpDeclineLabel"),
      showEventChoice: readFormChecked(formData, "rsvpShowEventChoice"),
    },
    cover: {
      ...base.cover,
      showLogo: readFormChecked(formData, "coverShowLogo"),
      title: readFormText(formData, "coverTitle"),
      topText: readFormText(formData, "coverTopText"),
      bottomText: readFormText(formData, "coverBottomText"),
    },
    opening: {
      ...base.opening,
      show: readFormChecked(formData, "openingShow"),
      title: readFormText(formData, "openingTitle"),
      greeting: readFormText(formData, "openingGreeting"),
      buttonText: readFormText(formData, "openingButtonText"),
      showGuestName: readFormChecked(formData, "openingShowGuestName"),
    },
    gallery: {
      ...base.gallery,
      show: readFormChecked(formData, "galleryShow"),
      title: readFormText(formData, "galleryTitle"),
      description: readFormText(formData, "galleryDescription"),
    },
    videos: {
      ...base.videos,
      show: readFormChecked(formData, "videosShow"),
      title: readFormText(formData, "videosTitle"),
      description: readFormText(formData, "videosDescription"),
      items: readVideos(formData),
    },
    wishes: {
      title: readFormText(formData, "wishesTitle"),
      description: readFormText(formData, "wishesDescription"),
    },
    giftAccounts: readGifts(formData),
    giftAddress: readFormText(formData, "giftAddress"),
    story: readFormText(formData, "story"),
    guestList: readFormText(formData, "guestList"),
    music: readFormText(formData, "music"),
    notes: readFormText(formData, "notes"),
  };
}
