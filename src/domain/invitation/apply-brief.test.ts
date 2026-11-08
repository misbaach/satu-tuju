import { describe, expect, it } from "vitest";
import { applyBriefToLayout, formatBriefDate } from "./apply-brief";
import { type InvitationBrief, invitationBriefSchema } from "./brief";

const INVITATION = "30000000-0000-0000-0000-000000000001";

const brief: InvitationBrief = invitationBriefSchema.parse({
  groom: {
    nickname: "Andi",
    fullName: "Andi Pratama",
    parents: "Putra Bapak Budi",
    instagram: "@andi",
  },
  bride: {
    nickname: "Ani",
    fullName: "Ani Lestari",
    parents: "Putri Bapak Joko",
    instagram: "",
  },
  events: [
    {
      title: "Akad Nikah",
      date: "2026-12-12",
      startTime: "08:00",
      endTime: "",
      venue: "Masjid Raya",
      address: "Jl. Merdeka 1",
      mapsUrl: "",
    },
    {
      title: "Resepsi",
      date: "2026-12-12",
      startTime: "11:00",
      endTime: "14:00",
      venue: "Gedung Serbaguna",
      address: "",
      mapsUrl: "https://maps.google.com/?q=a",
    },
  ],
  story: "Bertemu di kampus.",
  giftAccounts: [{ bank: "BCA", number: "1234 5678", holder: "Ani Lestari" }],
  photos: [
    { path: `invitation-media/${INVITATION}/a.webp`, width: 800, height: 600 },
  ],
});

const themeLayout = {
  root: { props: { decor: "none" } },
  content: [
    {
      type: "cover",
      props: { id: "c", eyebrow: "The Wedding of", title: "Nama & Nama" },
    },
    {
      type: "couple",
      props: {
        id: "p",
        partners: [{ name: "X", photo: { path: "keep" } }, { name: "Y" }],
      },
    },
    {
      type: "event",
      props: {
        id: "e1",
        title: "Akad",
        date: "2026-01-01",
        startTime: "07:00",
        venue: "-",
        mapsUrl: "https://old",
      },
    },
    {
      type: "event",
      props: {
        id: "e2",
        title: "Resepsi",
        date: "2026-01-01",
        startTime: "07:00",
        venue: "-",
      },
    },
    {
      type: "countdown",
      props: { id: "t", target: "2026-01-01T00:00:00+07:00" },
    },
    { type: "gift", props: { id: "g", accounts: [] } },
    { type: "text", props: { id: "x", body: "Tetap" } },
  ],
};

describe("applyBriefToLayout", () => {
  const { layout, filled } = applyBriefToLayout(themeLayout, brief);
  const blocks = (layout as typeof themeLayout).content;

  it("fills the cover, couple, events and countdown from the data", () => {
    expect(blocks[0]?.props).toMatchObject({
      title: "Andi & Ani",
      dateText: "Sabtu, 12 Desember 2026",
      eyebrow: "The Wedding of",
    });
    expect(blocks[1]?.props.partners).toEqual([
      {
        name: "Andi",
        fullName: "Andi Pratama",
        parents: "Putra Bapak Budi",
        parentsShown: "show",
        instagram: "andi",
        bio: "",
        photo: { path: "keep" },
      },
      {
        name: "Ani",
        fullName: "Ani Lestari",
        parents: "Putri Bapak Joko",
        parentsShown: "show",
        instagram: "",
        bio: "",
      },
    ]);
    expect(blocks[1]?.props).toMatchObject({
      order: "groom_first",
      photos: "show",
    });
    expect(blocks[2]?.props).toEqual({
      id: "e1",
      title: "Akad Nikah",
      date: "2026-12-12",
      startTime: "08:00",
      timeZone: "WIB",
      venue: "Masjid Raya",
      address: "Jl. Merdeka 1",
      description: "",
      icon: "none",
      sectionTitle: "",
      sectionIntro: "",
      dresscodeNote: "",
      dresscodeColors: [],
    });
    expect(blocks[3]?.props).toMatchObject({
      endTime: "14:00",
      mapsUrl: "https://maps.google.com/?q=a",
    });
    expect(blocks[4]?.props.target).toBe("2026-12-12T08:00:00+07:00");
  });

  it("adds the gift accounts and leaves other blocks alone", () => {
    expect(blocks[5]?.props.accounts).toEqual(brief.giftAccounts);
    expect(blocks[6]).toEqual(themeLayout.content[6]);
    expect(layout).toMatchObject({ root: themeLayout.root });
  });

  it("reports what it filled; blocks the theme lacks are skipped", () => {
    expect(filled).toEqual(["cover", "couple", "event", "countdown", "gift"]);
  });
});

describe("applyBriefToLayout couple options", () => {
  it("passes on order, photos, titles and the couple's own photos", () => {
    const photo = {
      path: `invitation-media/${INVITATION}/g.webp`,
      width: 400,
      height: 400,
    };
    const { layout } = applyBriefToLayout(themeLayout, {
      ...brief,
      groom: { ...brief.groom, photo, bio: "Suka mendaki", showParents: false },
      couple: {
        title: "Assalamu'alaikum",
        subtitle: "Dengan memohon rahmat",
        brideFirst: true,
        showPhotos: false,
      },
    });
    const couple = (layout as { content: { props: Record<string, unknown> }[] })
      .content[1]?.props;
    expect(couple).toMatchObject({
      title: "Assalamu'alaikum",
      intro: "Dengan memohon rahmat",
      order: "bride_first",
      photos: "hide",
    });
    expect((couple?.partners as Record<string, unknown>[])[0]).toMatchObject({
      bio: "Suka mendaki",
      parentsShown: "hide",
      photo: { ...photo, alt: "Andi" },
    });
  });
});

describe("applyBriefToLayout events", () => {
  const withDays = (events: InvitationBrief["events"]): InvitationBrief => ({
    ...brief,
    eventsSection: { title: "Hari Pernikahan", description: "Kami memohon" },
    events,
    days: [
      {
        date: "2026-12-12",
        description: "",
        sameLocation: false,
        dresscode: {
          enabled: true,
          description: "Batik",
          colors: ["#b08d57"],
          men: null,
          women: null,
          notes: "Warna senada",
        },
      },
    ],
  });
  const [akad, resepsi] = brief.events as [
    InvitationBrief["events"][number],
    InvitationBrief["events"][number],
  ];

  it("points the cover and countdown at the main event, in its time zone", () => {
    const { layout } = applyBriefToLayout(
      themeLayout,
      withDays([akad, { ...resepsi, main: true, timeZone: "WITA" }]),
    );
    const blocks = (layout as { content: { props: Record<string, unknown> }[] })
      .content;
    expect(blocks[4]?.props.target).toBe("2026-12-12T11:00:00+08:00");
    expect(blocks[2]?.props).toMatchObject({
      sectionTitle: "Hari Pernikahan",
      sectionIntro: "Kami memohon",
      dresscodeNote: "Batik\n\nWarna senada",
      dresscodeColors: [{ color: "#b08d57" }],
    });
    // The dress code is shown once per day, on its first event.
    expect(blocks[3]?.props).toMatchObject({
      sectionTitle: "",
      dresscodeNote: "",
    });
  });

  it("leaves private events out of the invitation", () => {
    const { layout } = applyBriefToLayout(
      themeLayout,
      withDays([{ ...akad, private: true }, resepsi]),
    );
    const blocks = (layout as { content: { props: Record<string, unknown> }[] })
      .content;
    expect(blocks[2]?.props.title).toBe("Resepsi");
    expect(blocks[4]?.props.target).toBe("2026-12-12T11:00:00+07:00");
  });
});

describe("applyBriefToLayout RSVP", () => {
  const withRsvp = {
    root: { props: { hiddenBlocks: ["other"] } },
    content: [{ type: "rsvp", props: { id: "rsvp-1", title: "RSVP" } }],
  };

  it("passes on the customer's wording and limits", () => {
    const { layout, filled } = applyBriefToLayout(withRsvp, {
      ...brief,
      rsvp: {
        ...brief.rsvp,
        attendLabel: "Insya Allah hadir",
        maxPax: 3,
        showEventChoice: true,
      },
    });
    expect(filled).toEqual(["rsvp"]);
    expect(
      (layout as { content: { props: Record<string, unknown> }[] }).content[0]
        ?.props,
    ).toMatchObject({
      title: "RSVP",
      attendLabel: "Insya Allah hadir",
      maxPax: 3,
      eventChoice: "show",
    });
  });

  it("switches the RSVP section off and on with 'Tampilkan RSVP'", () => {
    const off = applyBriefToLayout(withRsvp, {
      ...brief,
      rsvp: { ...brief.rsvp, show: false },
    }).layout as { root: { props: { hiddenBlocks: string[] } } };
    expect(off.root.props.hiddenBlocks).toEqual(["other", "rsvp-1"]);
    const on = applyBriefToLayout(off, brief).layout as typeof off;
    expect(on.root.props.hiddenBlocks).toEqual(["other"]);
  });
});

describe("applyBriefToLayout gallery and video", () => {
  const layoutWith = {
    root: { props: {} },
    content: [
      { type: "gallery", props: { id: "g", title: "Galeri", photos: [] } },
      { type: "video", props: { id: "v", title: "Galeri Video", videos: [] } },
    ],
  };
  const photo = {
    path: `invitation-media/${INVITATION}/a.webp`,
    width: 800,
    height: 600,
    name: "foto.jpg",
    size: 1000,
  };

  it("fills the gallery title and intro, and the videos", () => {
    const { layout, filled } = applyBriefToLayout(layoutWith, {
      ...brief,
      photos: [photo],
      gallery: { show: true, title: "Potraits of Us", description: "Cinta" },
      videos: {
        show: true,
        title: "",
        description: "Segera dimulai",
        items: [{ title: "Prewedding", url: "https://youtu.be/xR-8Z1zmNtY" }],
      },
    });
    const [gallery, video] = (
      layout as { content: { props: Record<string, unknown> }[] }
    ).content;
    expect(filled).toEqual(["gallery", "video"]);
    expect(gallery?.props).toMatchObject({
      title: "Potraits of Us",
      intro: "Cinta",
      // The file name and size stay in the customer's data only.
      photos: [
        { photo: { path: photo.path, width: 800, height: 600, alt: "" } },
      ],
    });
    expect(video?.props).toMatchObject({
      title: "Galeri Video",
      intro: "Segera dimulai",
      videos: [{ title: "Prewedding", url: "https://youtu.be/xR-8Z1zmNtY" }],
    });
  });

  it("hides the photo or video section when switched off", () => {
    const { layout } = applyBriefToLayout(layoutWith, {
      ...brief,
      gallery: { show: false, title: "", description: "" },
      videos: { show: false, title: "", description: "", items: [] },
    });
    expect(
      (layout as { root: { props: { hiddenBlocks: string[] } } }).root.props
        .hiddenBlocks,
    ).toEqual(["g", "v"]);
  });
});

describe("applyBriefToLayout cover and opening screen", () => {
  const photo = (name: string) => ({
    path: `invitation-media/${INVITATION}/${name}.webp`,
    width: 900,
    height: 1600,
  });
  const layoutWith = {
    root: { props: { opening: "none" } },
    content: [
      {
        type: "cover",
        props: {
          id: "c",
          eyebrow: "The Wedding of",
          title: "Nama & Nama",
          backgroundImage: { path: "sample.webp", width: 1, height: 1 },
          logo: { path: "old-logo.webp", width: 1, height: 1 },
        },
      },
    ],
  };

  it("passes on the cover wording, logo and photos", () => {
    const { layout } = applyBriefToLayout(layoutWith, {
      ...brief,
      cover: {
        showLogo: true,
        logo: photo("logo"),
        title: "The Wedding",
        topText: "Wedding Invitation",
        bottomText: "#AndiAni",
        desktopPhoto: photo("desk"),
        mobilePhoto: photo("mob"),
      },
    });
    const cover = (layout as typeof layoutWith).content[0]?.props;
    expect(cover).toMatchObject({
      title: "The Wedding",
      eyebrow: "Wedding Invitation",
      bottomText: "#AndiAni",
      logo: { path: photo("logo").path, alt: "Logo Andi & Ani" },
      backgroundImage: { path: photo("desk").path, alt: "" },
      backgroundImageMobile: { path: photo("mob").path },
    });
  });

  it("keeps the theme's sample photo and drops the logo when switched off", () => {
    const { layout } = applyBriefToLayout(layoutWith, brief);
    const cover = (layout as typeof layoutWith).content[0]?.props;
    expect(cover?.title).toBe("Andi & Ani");
    expect(cover?.eyebrow).toBe("The Wedding of");
    expect(cover?.backgroundImage).toEqual(
      layoutWith.content[0]?.props.backgroundImage,
    );
    expect(cover).not.toHaveProperty("logo");
  });

  it("writes the opening screen settings onto the theme", () => {
    const { layout } = applyBriefToLayout(layoutWith, {
      ...brief,
      opening: {
        ...brief.opening,
        title: "Andi & Ani",
        buttonText: "Buka",
        effect: "sakura",
        effectIntensity: 5,
        effectSpeed: "fast",
        mobilePhoto: photo("open"),
        loading: { ...brief.opening.loading, show: true, text: "A & A" },
      },
    });
    const root = (layout as { root: { props: Record<string, unknown> } }).root;
    expect(root.props.opening).toBe("gate");
    expect(root.props.openingScreen).toMatchObject({
      title: "Andi & Ani",
      greeting: "",
      buttonText: "Buka",
      effect: "sakura",
      effectIntensity: 5,
      effectSpeed: "fast",
      imageMobile: { path: photo("open").path },
      loading: { show: true, content: "text", text: "A & A" },
    });
    expect(root.props.openingScreen).not.toHaveProperty("image");
    const off = applyBriefToLayout(layoutWith, {
      ...brief,
      opening: { ...brief.opening, show: false },
    }).layout as typeof layoutWith;
    expect(off.root.props.opening).toBe("none");
  });
});

describe("applyBriefToLayout wishes", () => {
  const layoutWith = {
    root: { props: {} },
    content: [
      { type: "wishes", props: { id: "w", title: "Ucapan & Doa", intro: "" } },
    ],
  };

  it("passes on the customer's title and intro", () => {
    const { layout, filled } = applyBriefToLayout(layoutWith, {
      ...brief,
      wishes: { title: "Wedding Wish", description: "Doakan kami" },
    });
    expect(filled).toEqual(["wishes"]);
    expect((layout as typeof layoutWith).content[0]?.props).toEqual({
      id: "w",
      title: "Wedding Wish",
      intro: "Doakan kami",
    });
  });

  it("leaves the theme's wording when nothing was written", () => {
    const { filled } = applyBriefToLayout(layoutWith, brief);
    expect(filled).toEqual([]);
  });
});

describe("formatBriefDate", () => {
  it("writes the date in Indonesian", () => {
    expect(formatBriefDate("2027-02-07")).toBe("Minggu, 7 Februari 2027");
  });
});
