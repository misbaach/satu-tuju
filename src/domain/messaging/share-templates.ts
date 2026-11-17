/**
 * Kata pengantar for Basic, where the customer sends the invitations themselves. Written
 * with the bracket placeholders the customer sees and inserts ("[nama]", ...), so a
 * template and a hand-written message look the same in the editor.
 */
export interface ShareTemplate {
  readonly key: string;
  readonly title: string;
  readonly body: string;
}

const lines = (...parts: string[]) => parts.join("\n");

export const SHARE_TEMPLATES: readonly ShareTemplate[] = [
  {
    key: "formal",
    title: "Formal",
    body: lines(
      "*Undangan Pernikahan*",
      "",
      "Yth. *[nama]*,",
      "",
      "Tanpa mengurangi rasa hormat, kami mengundang Anda untuk hadir di pernikahan [mempelai] pada [tanggal], pukul [jam], di [lokasi].",
      "",
      "Info lengkap dan konfirmasi kehadiran:",
      "[link-undangan]",
      "",
      "Merupakan kehormatan bagi kami atas kehadiran dan doa restunya. Terima kasih.",
    ),
  },
  {
    key: "islami",
    title: "Islami",
    body: lines(
      "*Undangan Pernikahan*",
      "",
      "Assalamu'alaikum Warahmatullahi Wabarakatuh.",
      "",
      "Yth. *[nama]*,",
      "",
      "Dengan memohon rahmat dan ridha Allah SWT, kami mengundang Bapak/Ibu/Saudara/i untuk hadir di pernikahan [mempelai] pada [tanggal], pukul [jam], di [lokasi].",
      "",
      "Info lengkap dan konfirmasi kehadiran:",
      "[link-undangan]",
      "",
      "Merupakan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu.",
      "",
      "Wassalamu'alaikum Warahmatullahi Wabarakatuh.",
    ),
  },
  {
    key: "nasrani",
    title: "Nasrani",
    body: lines(
      "*Undangan Pernikahan*",
      "",
      "Salam damai dalam kasih Kristus.",
      "",
      "Yth. *[nama]*,",
      "",
      "Dengan sukacita kami mengundang Bapak/Ibu/Saudara/i ke pemberkatan dan resepsi pernikahan [mempelai] pada [tanggal], pukul [jam], di [lokasi].",
      "",
      "Info lengkap dan konfirmasi kehadiran:",
      "[link-undangan]",
      "",
      "Kehadiran dan doa Bapak/Ibu/Saudara/i merupakan berkat bagi kami. Tuhan memberkati.",
    ),
  },
  {
    key: "hindu",
    title: "Hindu",
    body: lines(
      "*Undangan Pernikahan*",
      "",
      "Om Swastiastu.",
      "",
      "Yth. *[nama]*,",
      "",
      "Atas asung kertha wara nugraha Ida Sang Hyang Widhi Wasa, kami mengundang Bapak/Ibu/Saudara/i ke upacara pernikahan [mempelai] pada [tanggal], pukul [jam], di [lokasi].",
      "",
      "Info lengkap dan konfirmasi kehadiran:",
      "[link-undangan]",
      "",
      "Merupakan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu.",
      "",
      "Om Shanti Shanti Shanti Om.",
    ),
  },
  {
    key: "english",
    title: "English",
    body: lines(
      "*Wedding Invitation*",
      "",
      "Dear *[nama]*,",
      "",
      "We would love you to celebrate the wedding of [mempelai] on [tanggal], [jam], at [lokasi].",
      "",
      "Details and RSVP:",
      "[link-undangan]",
      "",
      "Thank you, and we hope to see you there.",
    ),
  },
];

/** What a Basic customer starts from before choosing or writing their own. */
export const DEFAULT_BASIC_SHARE_MESSAGE = SHARE_TEMPLATES[0]?.body ?? "";

/** The template a saved message came from, if it was not changed since. */
export function templateKeyOf(message: string): string | null {
  return (
    SHARE_TEMPLATES.find((template) => template.body === message)?.key ?? null
  );
}
