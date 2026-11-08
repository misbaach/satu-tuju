import type { ThemeChoice } from "@/application/editor/invitation-editor-service";
import { MiniCover } from "@/components/catalog/mini-cover";
import { SubmitButton } from "@/components/ui/submit-button";
import { chooseThemeAction } from "./actions";

/** First step of "Buat Undangan": the chosen theme becomes the starting draft. */
export function ThemePicker({
  invitationId,
  themes,
  replacesDraft,
}: {
  readonly invitationId: string;
  readonly themes: readonly ThemeChoice[];
  readonly replacesDraft: boolean;
}) {
  return (
    <section className="space-y-4">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold text-ink">Pilih Tema</h1>
        <p className="text-sm text-ink-soft">
          {replacesDraft
            ? "Memilih tema baru akan mengganti draft yang sedang kamu kerjakan."
            : "Mulai dari tema, lalu sesuaikan isi dan warnanya di editor."}
        </p>
      </div>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {themes.map((theme) => (
          <li key={theme.code} className="overflow-hidden nb-card">
            <MiniCover theme={theme.theme} title={theme.coverTitle} />
            <form action={chooseThemeAction} className="space-y-2 p-4">
              <input type="hidden" name="invitationId" value={invitationId} />
              <input type="hidden" name="themeCode" value={theme.code} />
              <p className="font-semibold text-ink">{theme.name}</p>
              <SubmitButton variant="secondary" pendingLabel="Memakai tema…">
                Pakai tema {theme.name}
              </SubmitButton>
            </form>
          </li>
        ))}
      </ul>
    </section>
  );
}
