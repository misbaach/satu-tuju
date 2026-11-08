import Form from "next/form";
import Link from "next/link";
import { SearchIcon } from "@/components/ui/icons";
import { customerGuestBookPath } from "@/config/routes";

export function GuestSearch({
  invitationId,
  search,
}: {
  readonly invitationId: string;
  readonly search: string | undefined;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Form
        action={customerGuestBookPath(invitationId)}
        className="flex min-h-11 flex-1 items-center gap-2"
      >
        <label className="flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-lg border-2 border-ink bg-surface px-3 text-ink-soft focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ink">
          <SearchIcon />
          <span className="sr-only">Cari nama atau nomor HP tamu</span>
          <input
            type="search"
            name="cari"
            defaultValue={search}
            placeholder="Cari nama / no HP"
            className="min-h-11 w-full bg-transparent text-sm text-ink outline-none"
          />
        </label>
        <button
          type="submit"
          className="min-h-11 rounded-lg border-2 border-ink bg-surface px-4 text-sm font-semibold text-ink hover:bg-muted"
        >
          Cari
        </button>
      </Form>
      {search ? (
        <Link
          href={customerGuestBookPath(invitationId)}
          className="inline-flex min-h-11 items-center text-sm text-ink underline underline-offset-4"
        >
          Hapus pencarian
        </Link>
      ) : null}
    </div>
  );
}
