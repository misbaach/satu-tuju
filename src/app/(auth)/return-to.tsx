import {
  firstSearchParam,
  type SearchParamValue,
} from "@/app/_shared/search-params";
import { RETURN_TO_PARAM, safeReturnPath } from "@/config/routes";

/** The page to come back to after signing in (?lanjut=…), read on the server. */
export async function readReturnTo(
  searchParams: Promise<Record<string, SearchParamValue>>,
): Promise<string | null> {
  return safeReturnPath(
    firstSearchParam((await searchParams)[RETURN_TO_PARAM]),
  );
}

/** Hidden form field, so the server action can redirect back. */
export function ReturnToField({
  returnTo,
}: {
  readonly returnTo: string | null;
}) {
  return returnTo ? (
    <input type="hidden" name={RETURN_TO_PARAM} value={returnTo} />
  ) : null;
}
