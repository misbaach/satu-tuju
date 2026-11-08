import {
  type GuestCategory,
  guestCategoryFrom,
  isEmailAddress,
  MAX_GROUP_NAME_LENGTH,
  MAX_GUEST_DESCRIPTION_LENGTH,
  MAX_GUEST_NAME_LENGTH,
  MAX_IMPORT_ROWS,
  MAX_SORT_CODE_LENGTH,
  normalizeGroupName,
} from "./guest-rules";
import { normalizePhoneNumber } from "./phone-number";

export interface ImportedGuest {
  /** Line in the paste, or row in the spreadsheet. */
  readonly line: number;
  readonly name: string;
  readonly phoneNumber: string | null;
  readonly groupName: string | null;
  readonly email: string | null;
  readonly description: string | null;
  readonly category: GuestCategory;
  readonly sortCode: string | null;
}

export type ImportProblem =
  | "missing_name"
  | "name_too_long"
  | "group_too_long"
  | "invalid_phone"
  | "invalid_email"
  | "text_too_long"
  | "duplicate_phone";

export interface ImportIssue {
  readonly line: number;
  readonly text: string;
  readonly problem: ImportProblem;
}

export interface ParsedGuestList {
  readonly guests: readonly ImportedGuest[];
  readonly issues: readonly ImportIssue[];
  /** True when there were more rows than one import accepts. */
  readonly truncated: boolean;
}

type Column =
  | "sortCode"
  | "name"
  | "description"
  | "category"
  | "email"
  | "phone"
  | "group";

/** Header names people use, written without spaces or punctuation. */
const HEADERS: Readonly<Record<string, Column>> = {
  nomorurut: "sortCode",
  nourut: "sortCode",
  urutan: "sortCode",
  nama: "name",
  name: "name",
  namatamu: "name",
  namalengkap: "name",
  deskripsi: "description",
  description: "description",
  keterangan: "description",
  kategori: "category",
  category: "category",
  email: "email",
  whatsapp: "phone",
  whatsappnumber: "phone",
  nomorwhatsapp: "phone",
  nowhatsapp: "phone",
  nowa: "phone",
  nohp: "phone",
  nomorhp: "phone",
  telepon: "phone",
  phone: "phone",
  grup: "group",
  group: "group",
  gruptamu: "group",
};

/** Without a header row: the old paste format "Nama, No HP, Grup". */
const DEFAULT_COLUMNS: readonly Column[] = ["name", "phone", "group"];

interface Row {
  readonly line: number;
  readonly cells: readonly string[];
  readonly text: string;
}

function headerColumns(cells: readonly string[]): (Column | null)[] | null {
  const columns = cells.map(
    (cell) => HEADERS[cell.toLowerCase().replace(/[^a-z]/g, "")] ?? null,
  );
  return columns.includes("name") ? columns : null;
}

function readRow(
  row: Row,
  columns: readonly (Column | null)[],
  positional: boolean,
): Partial<Record<Column, string>> {
  const values: Partial<Record<Column, string>> = {};
  row.cells.forEach((cell, index) => {
    const column = columns[index];
    if (column) values[column] = cell.trim();
  });
  // A typed group may itself contain the separator ("Teman, Kuliah"): keep the rest.
  if (positional && row.cells.length > DEFAULT_COLUMNS.length) {
    values.group = row.cells.slice(DEFAULT_COLUMNS.length - 1).join(" ");
  }
  return values;
}

function optional(value: string | undefined): string | null {
  const text = (value ?? "").trim().replace(/\s+/g, " ");
  return text === "" ? null : text;
}

interface CleanRow {
  readonly name: string;
  readonly rawPhone: string;
  readonly phoneNumber: string | null;
  readonly groupName: string | null;
  readonly email: string | null;
  readonly description: string | null;
  readonly sortCode: string | null;
}

function cleanRow(values: Partial<Record<Column, string>>): CleanRow {
  const rawPhone = (values.phone ?? "").trim();
  return {
    name: (values.name ?? "").trim().replace(/\s+/g, " "),
    rawPhone,
    phoneNumber: rawPhone === "" ? null : normalizePhoneNumber(rawPhone),
    groupName: normalizeGroupName(values.group ?? ""),
    email: optional(values.email)?.toLowerCase() ?? null,
    description: optional(values.description),
    sortCode: optional(values.sortCode),
  };
}

function problemOf(row: CleanRow): ImportProblem | null {
  if (row.name === "") return "missing_name";
  if (row.name.length > MAX_GUEST_NAME_LENGTH) return "name_too_long";
  if (row.rawPhone !== "" && row.phoneNumber === null) return "invalid_phone";
  if ((row.groupName?.length ?? 0) > MAX_GROUP_NAME_LENGTH) {
    return "group_too_long";
  }
  if (row.email && !isEmailAddress(row.email)) return "invalid_email";
  if (
    (row.description?.length ?? 0) > MAX_GUEST_DESCRIPTION_LENGTH ||
    (row.sortCode?.length ?? 0) > MAX_SORT_CODE_LENGTH
  ) {
    return "text_too_long";
  }
  return null;
}

function parseRow(
  values: Partial<Record<Column, string>>,
  line: number,
): ImportedGuest | { problem: ImportProblem } {
  const row = cleanRow(values);
  const problem = problemOf(row);
  if (problem) return { problem };
  const { rawPhone: _raw, ...fields } = row;
  return {
    line,
    ...fields,
    category: guestCategoryFrom(values.category ?? ""),
  };
}

function parseRows(rows: readonly Row[]): ParsedGuestList {
  const filled = rows.filter((row) => row.cells.some((cell) => cell.trim()));
  const header = headerColumns(filled[0]?.cells ?? []);
  const body = header ? filled.slice(1) : filled;
  const columns = header ?? DEFAULT_COLUMNS;

  const guests: ImportedGuest[] = [];
  const issues: ImportIssue[] = [];
  const seenPhones = new Set<string>();

  for (const row of body.slice(0, MAX_IMPORT_ROWS)) {
    const parsed = parseRow(readRow(row, columns, !header), row.line);
    if ("problem" in parsed) {
      issues.push({ line: row.line, text: row.text, problem: parsed.problem });
      continue;
    }
    // A number twice in one list would be sent the invitation twice.
    if (parsed.phoneNumber) {
      if (seenPhones.has(parsed.phoneNumber)) {
        issues.push({
          line: row.line,
          text: row.text,
          problem: "duplicate_phone",
        });
        continue;
      }
      seenPhones.add(parsed.phoneNumber);
    }
    guests.push(parsed);
  }

  return { guests, issues, truncated: body.length > MAX_IMPORT_ROWS };
}

/** Excel/Sheets paste uses tabs; typed lists usually use commas or semicolons. */
function splitColumns(line: string): string[] {
  const separator = line.includes("\t") ? "\t" : /[;,]/;
  return line.split(separator).map((column) => column.trim());
}

/**
 * Parses a pasted guest list, one guest per line: "Nama, No HP, Grup" (only the name is
 * required), or any columns under a header row such as "Nama, Email, Kategori".
 */
export function parseGuestList(text: string): ParsedGuestList {
  return parseRows(
    text.split(/\r?\n/).map((content, index) => ({
      line: index + 1,
      cells: splitColumns(content),
      text: content,
    })),
  );
}

/**
 * Rows read from a spreadsheet (.xlsx or .csv), the first row being the header:
 * Nomor urut, Nama, Deskripsi, Kategori, Email, WhatsApp, Grup — in any order, only
 * "Nama" required. Row numbers match the spreadsheet.
 */
export function parseGuestRows(
  rows: readonly (readonly string[])[],
): ParsedGuestList {
  return parseRows(
    rows.map((cells, index) => ({
      line: index + 1,
      cells,
      text: cells.filter((cell) => cell.trim()).join(", "),
    })),
  );
}

interface CsvCell {
  readonly value: string;
  readonly next: number;
  readonly rowEnd: boolean;
}

function isCellEnd(char: string | undefined, delimiter: string): boolean {
  return (
    char === undefined || char === delimiter || char === "\n" || char === "\r"
  );
}

/** One cell from `start`; a quoted cell may hold the delimiter, line breaks and "". */
function readCell(source: string, start: number, delimiter: string): CsvCell {
  let value = "";
  let index = start;
  if (source[index] === '"') {
    index += 1;
    while (index < source.length) {
      if (source[index] === '"' && source[index + 1] !== '"') {
        index += 1;
        break;
      }
      // A doubled quote inside quotes is one quote.
      if (source[index] === '"') index += 1;
      value += source[index];
      index += 1;
    }
  }
  while (!isCellEnd(source[index], delimiter)) {
    value += source[index];
    index += 1;
  }
  if (source[index] === "\r" && source[index + 1] === "\n") {
    return { value, next: index + 2, rowEnd: true };
  }
  return { value, next: index + 1, rowEnd: source[index] !== delimiter };
}

/** Splits CSV text into rows; handles quotes, and "," or ";" (Excel in Indonesian). */
export function parseCsv(text: string): string[][] {
  const source = text.replace(/^\uFEFF/, "");
  const firstLine = source.split(/\r?\n/, 1)[0] ?? "";
  const delimiter =
    (firstLine.match(/;/g)?.length ?? 0) > (firstLine.match(/,/g)?.length ?? 0)
      ? ";"
      : ",";
  const rows: string[][] = [];
  let row: string[] = [];
  let index = 0;
  while (index < source.length) {
    const cell = readCell(source, index, delimiter);
    row.push(cell.value);
    index = cell.next;
    if (cell.rowEnd) {
      rows.push(row);
      row = [];
    }
  }
  if (row.length > 0) rows.push(row);
  return rows;
}
