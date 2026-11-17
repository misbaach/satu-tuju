/** Limits of the customer's invitation data form; Zod-free so the form can use them. */
export const BRIEF_LIMITS = {
  shortText: 120,
  longText: 2000,
  events: 6,
  days: 4,
  dresscodeColors: 6,
  giftAccounts: 3,
  photos: 15,
  videos: 6,
  guestList: 20000,
} as const;

/** Icons a customer can put on an event ("Kustom ikon acara"). */
export const EVENT_ICONS = [
  "none",
  "rings",
  "mosque",
  "church",
  "cheers",
  "flower",
] as const;
export type EventIcon = (typeof EVENT_ICONS)[number];

/** Falling particles on the opening screen ("Efek"). */
export const OPENING_EFFECTS = [
  "none",
  "rose",
  "sakura",
  "sparkle",
  "cream",
  "snow",
  "white",
] as const;
export type OpeningEffect = (typeof OPENING_EFFECTS)[number];

/** Indonesian time zones; events are entered in local time. */
export const TIME_ZONES = ["WIB", "WITA", "WIT"] as const;
export type TimeZone = (typeof TIME_ZONES)[number];

export const TIME_ZONE_OFFSETS: Readonly<Record<TimeZone, string>> = {
  WIB: "+07:00",
  WITA: "+08:00",
  WIT: "+09:00",
};

/** Values of one person as the form edits them (all strings). */
export interface BriefPersonInput {
  nickname: string;
  fullName: string;
  parents: string;
  /** "Tampilkan nama orang tua di undangan". */
  showParents: boolean;
  instagram: string;
  bio: string;
  photo: BriefPhoto | null;
}

/** How the couple section reads ("Informasi Mempelai"). */
export interface BriefCoupleInput {
  title: string;
  subtitle: string;
  /** "Nama mempelai wanita duluan". */
  brideFirst: boolean;
  /** "Tampilkan foto profil di undangan". */
  showPhotos: boolean;
}

export interface BriefEventInput {
  title: string;
  date: string;
  startTime: string;
  /** Empty: "hingga selesai". */
  endTime: string;
  timeZone: TimeZone;
  venue: string;
  address: string;
  mapsUrl: string;
  description: string;
  /** "Acara utama": the one the countdown and the cover date use. */
  main: boolean;
  /** Family only: not put on the invitation guests see. */
  private: boolean;
  icon: EventIcon;
}

export interface BriefDresscodeInput {
  enabled: boolean;
  description: string;
  /** Hex colours, e.g. "#b08d57". */
  colors: string[];
  men: BriefPhoto | null;
  women: BriefPhoto | null;
  notes: string;
}

/** "Pengaturan RSVP": how guests are asked to confirm. */
export interface BriefRsvpInput {
  /** "Tampilkan RSVP". */
  show: boolean;
  question: string;
  attendLabel: string;
  declineLabel: string;
  paxQuestion: string;
  /** "Jumlah maksimal orang setiap undangan". */
  maxPax: number;
  /** "Tampilkan pilihan acara": attending guests tick the events they come to. */
  showEventChoice: boolean;
  attendMessage: string;
  declineMessage: string;
}

export const MAX_RSVP_PAX_SETTING = 10;

export const DEFAULT_RSVP: BriefRsvpInput = {
  show: true,
  question: "Apakah kamu akan hadir?",
  attendLabel: "Hadir",
  declineLabel: "Tidak hadir",
  paxQuestion: "Jumlah tamu yang datang termasuk kamu?",
  maxPax: 2,
  showEventChoice: false,
  attendMessage: "",
  declineMessage: "",
};

/** What belongs to a whole day: shared location and the dress code. */
export interface BriefDayInput {
  date: string;
  description: string;
  /** "Lokasi sama dalam satu hari": every event of the day uses the first one's place. */
  sameLocation: boolean;
  dresscode: BriefDresscodeInput;
}

export interface BriefPhoto {
  readonly path: string;
  readonly width: number;
  readonly height: number;
  /** The file's name and size as uploaded, shown on the photo card. */
  readonly name?: string | undefined;
  readonly size?: number | undefined;
}

export interface BriefVideoInput {
  title: string;
  /** A YouTube link (or id), as pasted. */
  url: string;
}

/** "Ucapan Pernikahan": the wishes section's title and intro. */
export interface BriefWishesInput {
  title: string;
  description: string;
}

/** "Settingan Cover": the top of the invitation. */
export interface BriefCoverInput {
  showLogo: boolean;
  /** Monogram / initials. */
  logo: BriefPhoto | null;
  /** Empty: "Groom & Bride". */
  title: string;
  /** "Teks atas", e.g. "Wedding Invitation". */
  topText: string;
  /** "Teks bawah", e.g. the couple's hashtag. */
  bottomText: string;
  desktopPhoto: BriefPhoto | null;
  mobilePhoto: BriefPhoto | null;
}

export interface BriefLoadingInput {
  show: boolean;
  background: string;
  content: "logo" | "text";
  logo: BriefPhoto | null;
  text: string;
  textColor: string;
  loadingText: string;
  loadingTextColor: string;
}

/** "Settingan Cover Pembuka": the screen with "Buka Undangan". */
export interface BriefOpeningInput {
  show: boolean;
  title: string;
  /** "Sapa tamu general", e.g. "Kepada Yth.". */
  greeting: string;
  buttonText: string;
  /** "Tampilkan sapa tamu undangan": the guest's name under the greeting. */
  showGuestName: boolean;
  effect: OpeningEffect;
  /** 1 (sangat sedikit) to 5 (sangat banyak). */
  effectIntensity: number;
  effectSpeed: "normal" | "fast";
  desktopPhoto: BriefPhoto | null;
  mobilePhoto: BriefPhoto | null;
  loading: BriefLoadingInput;
}

export const EMPTY_COVER: BriefCoverInput = {
  showLogo: false,
  logo: null,
  title: "",
  topText: "",
  bottomText: "",
  desktopPhoto: null,
  mobilePhoto: null,
};

export const EMPTY_OPENING: BriefOpeningInput = {
  show: true,
  title: "",
  /** Empty: the cover's own greeting. */
  greeting: "",
  buttonText: "Buka Undangan",
  showGuestName: true,
  effect: "none",
  effectIntensity: 3,
  effectSpeed: "normal",
  desktopPhoto: null,
  mobilePhoto: null,
  loading: {
    show: false,
    background: "#ffffff",
    content: "text",
    logo: null,
    text: "",
    textColor: "#1c1917",
    loadingText: "",
    loadingTextColor: "#1c1917",
  },
};

/** "Foto" / "Video" in Galeri: shown or not, with a title and intro of their own. */
export interface BriefSectionInput {
  show: boolean;
  title: string;
  description: string;
}

export interface InvitationBriefInput {
  groom: BriefPersonInput;
  bride: BriefPersonInput;
  couple: BriefCoupleInput;
  /** Title and intro above the events ("Hari Pernikahan"). */
  eventsSection: { title: string; description: string };
  events: BriefEventInput[];
  days: BriefDayInput[];
  rsvp: BriefRsvpInput;
  gallery: BriefSectionInput;
  cover: BriefCoverInput;
  opening: BriefOpeningInput;
  wishes: BriefWishesInput;
  videos: BriefSectionInput & { items: BriefVideoInput[] };
  story: string;
  giftAccounts: { bank: string; number: string; holder: string }[];
  giftAddress: string;
  photos: BriefPhoto[];
  guestList: string;
  music: string;
  notes: string;
}

const EMPTY_PERSON: BriefPersonInput = {
  nickname: "",
  fullName: "",
  parents: "",
  showParents: true,
  instagram: "",
  bio: "",
  photo: null,
};

export const EMPTY_COUPLE: BriefCoupleInput = {
  title: "",
  subtitle: "",
  brideFirst: false,
  showPhotos: true,
};

export const EMPTY_EVENT: BriefEventInput = {
  title: "",
  date: "",
  startTime: "",
  endTime: "",
  timeZone: "WIB",
  venue: "",
  address: "",
  mapsUrl: "",
  description: "",
  main: false,
  private: false,
  icon: "none",
};

export function emptyDay(date: string): BriefDayInput {
  return {
    date,
    description: "",
    sameLocation: false,
    dresscode: {
      enabled: false,
      description: "",
      colors: [],
      men: null,
      women: null,
      notes: "",
    },
  };
}

export const EMPTY_BRIEF: InvitationBriefInput = {
  groom: { ...EMPTY_PERSON },
  bride: { ...EMPTY_PERSON },
  couple: { ...EMPTY_COUPLE },
  eventsSection: { title: "", description: "" },
  // Acara 1 is the reception, Acara 2 the akad (the order the team works in).
  events: [
    { ...EMPTY_EVENT, title: "Resepsi", main: true },
    { ...EMPTY_EVENT, title: "Akad Nikah" },
  ],
  days: [],
  rsvp: { ...DEFAULT_RSVP },
  gallery: { show: true, title: "", description: "" },
  cover: { ...EMPTY_COVER },
  opening: { ...EMPTY_OPENING, loading: { ...EMPTY_OPENING.loading } },
  wishes: { title: "", description: "" },
  videos: { show: true, title: "", description: "", items: [] },
  story: "",
  giftAccounts: [],
  giftAddress: "",
  photos: [],
  guestList: "",
  music: "",
  notes: "",
};
