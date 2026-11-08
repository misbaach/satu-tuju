import Form from "next/form";
import { PREVIEW_GUEST_NAME_PARAM, themePreviewPath } from "@/config/routes";

/** "Coba Nama Tamu": a GET form, so it also works before JavaScript loads. */
export function GuestNameForm({
  themeCode,
  currentName,
}: {
  readonly themeCode: string;
  readonly currentName: string;
}) {
  return (
    <Form
      action={themePreviewPath(themeCode)}
      scroll={false}
      className="flex gap-2"
    >
      <label htmlFor="preview-guest-name" className="sr-only">
        Nama tamu
      </label>
      <input
        id="preview-guest-name"
        name={PREVIEW_GUEST_NAME_PARAM}
        defaultValue={currentName}
        placeholder="Ketik nama tamu"
        maxLength={60}
        autoComplete="off"
        className="min-h-11 min-w-0 flex-1 rounded-lg border-2 border-ink bg-surface px-3 py-2 text-base text-ink outline-none focus:border-ink focus:ring-2 focus:ring-ink/15"
      />
      <button
        type="submit"
        className="min-h-11 rounded-lg nb-press border-2 border-ink bg-gold px-4 text-sm font-semibold text-ink"
      >
        Coba nama
      </button>
    </Form>
  );
}
