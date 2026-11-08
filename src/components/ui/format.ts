const RUPIAH = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

const DATE_TIME = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Jakarta",
});

const NUMBER = new Intl.NumberFormat("id-ID");

const SHORT_DATE = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Asia/Jakarta",
});

export function formatRupiah(amount: number): string {
  return RUPIAH.format(amount);
}

/** Admin and customers are in Indonesia; timestamps are shown in WIB. */
export function formatDateTime(isoTimestamp: string): string {
  return `${DATE_TIME.format(new Date(isoTimestamp))} WIB`;
}

export function formatNumber(value: number): string {
  return NUMBER.format(value);
}

/** "12 Des 2026", in WIB. */
export function formatShortDate(isoTimestamp: string): string {
  return SHORT_DATE.format(new Date(isoTimestamp));
}

/** "6281234567890" -> "+62 812-3456-7890"; other countries are shown as "+<digits>". */
export function formatPhoneNumber(e164Digits: string): string {
  if (!e164Digits.startsWith("62")) {
    return `+${e164Digits}`;
  }
  const local = e164Digits.slice(2);
  const groups = [local.slice(0, 3), local.slice(3, 7), local.slice(7)].filter(
    Boolean,
  );
  return `+62 ${groups.join("-")}`;
}

const MONTH_YEAR = new Intl.DateTimeFormat("id-ID", {
  month: "long",
  year: "numeric",
  timeZone: "Asia/Jakarta",
});

/** "Oktober 2026", in WIB. */
export function formatMonthYear(date: Date): string {
  return MONTH_YEAR.format(date);
}
