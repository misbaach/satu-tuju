import type { Metadata } from "next";
import { cacheLife, cacheTag } from "next/cache";
import Form from "next/form";
import Link from "next/link";
import { firstSearchParam } from "@/app/_shared/search-params";
import type { LibraryKind } from "@/application/library/library-admin-ports";
import type { LibraryItemSummary } from "@/application/library/library-admin-service";
import { MiniCover } from "@/components/catalog/mini-cover";
import { BUTTON_CLASSES } from "@/components/ui/button-styles";
import { formatDateTime, formatNumber } from "@/components/ui/format";
import { ChevronRightIcon, PlusIcon, SearchIcon } from "@/components/ui/icons";
import { getProfileInPrivateCache, requireAdmin } from "@/composition/auth";
import { getLibraryAdminService } from "@/composition/library";
import { PRIVATE_PAGES_TAG } from "@/composition/private-pages";
import {
  adminLibraryItemPath,
  adminNewLibraryItemPath,
  LIBRARY_KIND_PARAM,
  ROUTES,
} from "@/config/routes";
import { isAdmin } from "@/domain/account/profile";
import { AdminPageHeader, Panel } from "../admin-ui";
import {
  KIND_LABELS,
  kindFromSearchParam,
  PROBLEM_LABELS,
} from "./library-labels";

export const metadata: Metadata = { title: "Perpustakaan" };

export const instant = false;

type Props = PageProps<"/admin/perpustakaan">;

const STATE_FILTERS = {
  all: "Semua",
  active: "Aktif",
  inactive: "Nonaktif",
} as const;
type StateFilter = keyof typeof STATE_FILTERS;

function libraryHref(filter: {
  readonly kind: LibraryKind;
  readonly state?: StateFilter;
  readonly search?: string | undefined;
}): string {
  const params = new URLSearchParams({ [LIBRARY_KIND_PARAM]: filter.kind });
  if (filter.state && filter.state !== "all")
    params.set("status", filter.state);
  if (filter.search) params.set("q", filter.search);
  return `${ROUTES.adminLibrary}?${params.toString()}`;
}

function matches(
  item: LibraryItemSummary,
  state: StateFilter,
  search: string | undefined,
): boolean {
  if (state === "active" && !item.isActive) return false;
  if (state === "inactive" && item.isActive) return false;
  if (!search) return true;
  const needle = search.toLowerCase();
  return (
    item.name.toLowerCase().includes(needle) ||
    item.code.toLowerCase().includes(needle)
  );
}

function StatusChips({ item }: { readonly item: LibraryItemSummary }) {
  return (
    <span className="flex flex-wrap gap-1.5 text-xs font-semibold">
      <span
        className={`rounded-full border-2 border-ink px-2 py-0.5 ${item.isActive ? "bg-status-ok-soft" : "bg-muted text-ink-soft"}`}
      >
        {item.isActive ? "Aktif" : "Nonaktif"}
      </span>
      {item.availableToCustomers ? null : (
        <span className="rounded-full border-2 border-ink bg-status-move-soft px-2 py-0.5">
          Hanya admin
        </span>
      )}
    </span>
  );
}

const COMPONENT_GRID =
  "md:grid md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_70px_minmax(0,1.2fr)_minmax(0,1.2fr)_16px] md:items-center md:gap-4";

function ComponentTable({
  items,
}: {
  readonly items: readonly LibraryItemSummary[];
}) {
  return (
    <Panel flush>
      <div
        aria-hidden="true"
        className={`hidden border-b-2 border-ink px-4 py-2 text-xs font-semibold tracking-wide text-ink-soft uppercase ${COMPONENT_GRID}`}
      >
        <span>Nama</span>
        <span>Kode</span>
        <span>Urutan</span>
        <span>Status</span>
        <span>Diubah</span>
        <span />
      </div>
      <ul aria-label="Daftar komponen" className="divide-y divide-line">
        {items.map((item) => (
          <li key={item.id}>
            <Link
              href={adminLibraryItemPath(item.id)}
              aria-label={`${item.name}, kode ${item.code}, ${item.isActive ? "aktif" : "nonaktif"}${item.problem ? `, masalah ${PROBLEM_LABELS[item.problem]}` : ""}`}
              className={`group flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3 transition-colors duration-150 hover:bg-brand-soft ${COMPONENT_GRID}`}
            >
              <span className="min-w-0 flex-1 basis-full md:basis-auto">
                <span className="block truncate text-sm font-semibold text-ink">
                  {item.name}
                </span>
                {item.problem ? (
                  <span className="block text-xs text-danger">
                    {PROBLEM_LABELS[item.problem]}
                  </span>
                ) : null}
              </span>
              <code className="truncate text-xs text-ink">{item.code}</code>
              <span className="text-sm text-ink-soft tabular-nums max-md:hidden">
                {item.sortOrder}
              </span>
              <StatusChips item={item} />
              <span className="text-xs text-ink-soft max-md:hidden">
                {formatDateTime(item.updatedAt)}
              </span>
              <span className="text-ink-soft transition-transform duration-150 group-hover:translate-x-0.5 max-md:hidden">
                <ChevronRightIcon />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

function ThemeGrid({
  items,
}: {
  readonly items: readonly LibraryItemSummary[];
}) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
      {items.map((item) => (
        <li key={item.id}>
          <Link
            href={adminLibraryItemPath(item.id)}
            className="nb-card nb-press block overflow-hidden"
          >
            <div className="border-b-2 border-ink">
              {item.preview ? (
                <MiniCover
                  theme={item.preview.theme}
                  title={item.preview.coverTitle}
                  className="aspect-[16/9]"
                />
              ) : (
                <div className="flex aspect-[16/9] items-center justify-center bg-muted text-sm text-ink-soft">
                  Tanpa pratinjau
                </div>
              )}
            </div>
            <div className="space-y-2 p-3">
              <div className="flex items-baseline justify-between gap-2">
                <p className="truncate font-semibold text-ink">{item.name}</p>
                <code className="shrink-0 text-xs text-ink-soft">
                  {item.code}
                </code>
              </div>
              <StatusChips item={item} />
              {item.problem ? (
                <p className="text-xs text-danger">
                  {PROBLEM_LABELS[item.problem]}
                </p>
              ) : null}
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default function LibraryPage({ searchParams }: Props) {
  return <Library searchParams={searchParams} />;
}

async function loadLibrary() {
  "use cache: private";
  cacheLife({ stale: 30 });
  cacheTag(PRIVATE_PAGES_TAG);
  const admin = await getProfileInPrivateCache();
  if (!admin || !isAdmin(admin)) return null;
  const service = await getLibraryAdminService("prefetch");
  const [components, themes] = await Promise.all([
    service.list(admin, "component"),
    service.list(admin, "theme"),
  ]);
  return { components, themes };
}

async function Library({ searchParams }: Pick<Props, "searchParams">) {
  const query = await searchParams;
  const kind = kindFromSearchParam(query[LIBRARY_KIND_PARAM]);
  const rawState = firstSearchParam(query.status);
  const state: StateFilter =
    rawState === "active" || rawState === "inactive" ? rawState : "all";
  const search = firstSearchParam(query.q)?.trim() || undefined;

  const data = await loadLibrary();
  if (!data) {
    await requireAdmin();
    return null;
  }
  const { components, themes } = data;
  const all = kind === "theme" ? themes : components;
  const shown = all.filter((item) => matches(item, state, search));
  const countFor = (filter: StateFilter) =>
    all.filter((item) => matches(item, filter, undefined)).length;

  return (
    <>
      <AdminPageHeader
        title="Perpustakaan"
        description="Komponen dan tema untuk editor & galeri. Perubahan langsung berlaku, tanpa deploy."
        actions={
          <Link
            href={adminNewLibraryItemPath(kind)}
            className={BUTTON_CLASSES.primary}
          >
            <PlusIcon />
            Tambah {KIND_LABELS[kind].toLowerCase()}
          </Link>
        }
      />

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <nav
            aria-label="Jenis"
            className="flex rounded-lg border-2 border-ink bg-surface p-0.5"
          >
            {(["component", "theme"] as const).map((option) => (
              <Link
                key={option}
                href={libraryHref({ kind: option })}
                aria-current={option === kind ? "page" : undefined}
                className="inline-flex min-h-11 items-center gap-2 rounded-md px-3 text-sm font-semibold text-ink-soft aria-[current=page]:bg-ink aria-[current=page]:text-white"
              >
                {KIND_LABELS[option]}
                <span className="text-xs tabular-nums opacity-80">
                  {formatNumber(
                    (option === "theme" ? themes : components).length,
                  )}
                </span>
              </Link>
            ))}
          </nav>
          <nav aria-label="Status" className="flex gap-1">
            {(Object.keys(STATE_FILTERS) as StateFilter[]).map((option) => (
              <Link
                key={option}
                href={libraryHref({ kind, state: option, search })}
                aria-current={option === state ? "page" : undefined}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border-2 border-transparent px-3 text-sm text-ink-soft hover:border-ink hover:text-ink aria-[current=page]:border-ink aria-[current=page]:bg-brand aria-[current=page]:font-semibold aria-[current=page]:text-ink"
              >
                {STATE_FILTERS[option]}
                <span className="text-xs tabular-nums">
                  {formatNumber(countFor(option))}
                </span>
              </Link>
            ))}
          </nav>
        </div>
        <Form action={ROUTES.adminLibrary} className="w-full sm:w-64">
          <input type="hidden" name={LIBRARY_KIND_PARAM} value={kind} />
          {state !== "all" ? (
            <input type="hidden" name="status" value={state} />
          ) : null}
          <label className="flex min-h-11 items-center gap-2 rounded-lg border-2 border-ink bg-surface px-3 text-ink-soft focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ink">
            <SearchIcon />
            <span className="sr-only">Cari nama atau kode</span>
            <input
              type="search"
              name="q"
              defaultValue={search}
              placeholder="Cari nama / kode"
              className="min-h-11 w-full bg-transparent text-sm text-ink outline-none"
            />
          </label>
        </Form>
      </div>

      {shown.length === 0 ? (
        <div className="nb-card px-4 py-10 text-center text-sm text-ink-soft">
          Tidak ada {KIND_LABELS[kind].toLowerCase()} yang cocok.
        </div>
      ) : kind === "theme" ? (
        <ThemeGrid items={shown} />
      ) : (
        <ComponentTable items={shown} />
      )}
    </>
  );
}
