import Form from "next/form";
import {
  PREVIEW_GUEST_NAME_PARAM,
  PREVIEW_MOTION_PARAM,
  themePreviewPath,
} from "@/config/routes";

/** "Coba Nama Tamu": a GET form, so it also works before JavaScript loads. */
export function GuestNameForm({
  themeCode,
  currentName,
  fullMotion = false,
  inputId = "preview-guest-name",
  autoFocus = false,
}: {
  readonly themeCode: string;
  readonly currentName: string;
  /** Keeps the Full Motion version while trying a name. */
  readonly fullMotion?: boolean;
  /** Unique per form: the page has one in the side panel and one in the phone sheet. */
  readonly inputId?: string;
  readonly autoFocus?: boolean;
}) {
  return (
    <Form
      action={themePreviewPath(themeCode)}
      scroll={false}
      className="flex gap-2"
    >
      {fullMotion ? (
        <input type="hidden" name={PREVIEW_MOTION_PARAM} value="full" />
      ) : null}
      <label htmlFor={inputId} className="sr-only">
        Nama tamu
      </label>
      <input
        id={inputId}
        // biome-ignore lint/a11y/noAutofocus: the sheet opens to type a name right away
        autoFocus={autoFocus}
        name={PREVIEW_GUEST_NAME_PARAM}
        defaultValue={currentName}
        placeholder="Ketik nama tamu"
        maxLength={60}
        autoComplete="off"
        className="min-h-11 min-w-0 flex-1 rounded-lg border-2 border-ink bg-surface px-3 py-2 text-base text-ink outline-none focus:border-ink focus:ring-2 focus:ring-ink/15"
      />
      <button
        type="submit"
        className="min-h-11 rounded-lg nb-press border-2 border-ink bg-brand px-4 text-sm font-semibold text-ink"
      >
        Coba nama
      </button>
    </Form>
  );
}
