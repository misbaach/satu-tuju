export type SearchParamValue = string | string[] | undefined;

export function firstSearchParam(value: SearchParamValue): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/** 1-based page number from `?halaman=`; anything invalid falls back to page 1. */
export function pageFromSearchParam(value: SearchParamValue): number {
  const page = Number(firstSearchParam(value));
  return Number.isInteger(page) && page > 0 ? page : 1;
}
