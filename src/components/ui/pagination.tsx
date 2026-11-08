import Link from "next/link";

const PAGE_BUTTON =
  "inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border-2 border-transparent px-2 text-sm font-medium text-ink-soft hover:border-ink hover:bg-surface hover:text-ink";

function pagesToShow(
  page: number,
  pageCount: number,
): readonly (number | "ellipsis")[] {
  if (pageCount <= 7) {
    return Array.from({ length: pageCount }, (_, index) => index + 1);
  }
  const wanted = [...new Set([1, pageCount, page - 1, page, page + 1])]
    .filter((value) => value >= 1 && value <= pageCount)
    .sort((a, b) => a - b);
  const result: (number | "ellipsis")[] = [];
  for (let index = 0; index < wanted.length; index += 1) {
    const value = wanted[index];
    const previous = wanted[index - 1];
    if (value === undefined) continue;
    if (previous !== undefined && value - previous > 1) {
      result.push("ellipsis");
    }
    result.push(value);
  }
  return result;
}

/** Previous / next and numbered pages; nothing when everything fits on one page. */
export function Pagination({
  page,
  pageCount,
  hrefForPage,
}: {
  readonly page: number;
  readonly pageCount: number;
  readonly hrefForPage: (page: number) => string;
}) {
  if (pageCount <= 1) {
    return null;
  }
  const pages = pagesToShow(page, pageCount);

  return (
    <nav
      aria-label="Halaman"
      className="flex flex-wrap items-center justify-between gap-2 text-sm"
    >
      {page > 1 ? (
        <Link href={hrefForPage(page - 1)} className={PAGE_BUTTON}>
          ← Sebelumnya
        </Link>
      ) : (
        <span className={`${PAGE_BUTTON} pointer-events-none opacity-40`}>
          ← Sebelumnya
        </span>
      )}

      <ul className="hidden items-center gap-1 sm:flex">
        {pages.map((item, index) =>
          item === "ellipsis" ? (
            <li
              key={`ellipsis-after-${pages[index - 1] ?? "start"}`}
              aria-hidden="true"
              className="px-1 text-ink-soft"
            >
              …
            </li>
          ) : (
            <li key={item}>
              <Link
                href={hrefForPage(item)}
                aria-current={item === page ? "page" : undefined}
                className={`${PAGE_BUTTON} aria-[current=page]:border-ink aria-[current=page]:bg-ink aria-[current=page]:text-white`}
              >
                {item}
              </Link>
            </li>
          ),
        )}
      </ul>

      <span className="text-ink-soft sm:hidden">
        Halaman {page} dari {pageCount}
      </span>

      {page < pageCount ? (
        <Link href={hrefForPage(page + 1)} className={PAGE_BUTTON}>
          Berikutnya →
        </Link>
      ) : (
        <span className={`${PAGE_BUTTON} pointer-events-none opacity-40`}>
          Berikutnya →
        </span>
      )}
    </nav>
  );
}

export function pageCountFor(total: number, pageSize: number): number {
  return Math.max(1, Math.ceil(total / pageSize));
}
