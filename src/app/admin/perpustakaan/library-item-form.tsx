"use client";

import { type ReactNode, useActionState } from "react";
import type { LibraryKind } from "@/application/library/library-admin-ports";
import { ActionNotice } from "@/components/ui/action-notice";
import { ConfirmSubmitButton } from "@/components/ui/confirm-submit-button";
import { SubmitButton } from "@/components/ui/submit-button";
import { TextField } from "@/components/ui/text-field";
import { Panel } from "../admin-ui";
import { deleteThemeAction, saveLibraryItemAction } from "./actions";
import type { LibraryFormState, LibraryFormValues } from "./form-state";

function JsonField({
  name,
  label,
  hint,
  defaultValue,
  error,
}: {
  readonly name: keyof LibraryFormValues;
  readonly label: string;
  readonly hint: ReactNode;
  readonly defaultValue: string;
  readonly error: string | undefined;
}) {
  const id = `library-${name}`;
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <label htmlFor={id} className="block text-sm font-semibold text-ink">
        {label}
      </label>
      <p className="text-xs text-ink-soft">{hint}</p>
      <textarea
        id={id}
        name={name}
        rows={22}
        spellCheck={false}
        defaultValue={defaultValue}
        aria-invalid={error ? true : undefined}
        className="block w-full flex-1 rounded-lg border-2 border-ink bg-paper px-3 py-2 font-mono text-xs leading-relaxed text-ink outline-none focus:bg-surface aria-invalid:border-danger"
      />
      {error ? <p className="text-sm text-danger">{error}</p> : null}
    </div>
  );
}

function Checkbox({
  name,
  label,
  hint,
  defaultChecked,
}: {
  readonly name: keyof LibraryFormValues;
  readonly label: string;
  readonly hint: string;
  readonly defaultChecked: boolean;
}) {
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-lg border-2 border-transparent p-2 hover:border-ink hover:bg-paper">
      <input
        type="checkbox"
        name={name}
        defaultChecked={defaultChecked}
        className="mt-0.5 size-4 shrink-0 accent-ink"
      />
      <span>
        <span className="block text-sm font-semibold text-ink">{label}</span>
        <span className="block text-xs text-ink-soft">{hint}</span>
      </span>
    </label>
  );
}

/**
 * Library item editor: identity and JSON on the left, settings and save on the right.
 * `details` (dates, version) and the theme's delete button sit in the right column too.
 */
export function LibraryItemForm({
  kind,
  id,
  initialState,
  details,
}: {
  readonly kind: LibraryKind;
  readonly id: string | null;
  readonly initialState: LibraryFormState;
  readonly details?: ReactNode;
}) {
  const [state, formAction] = useActionState(
    saveLibraryItemAction,
    initialState,
  );
  const { values, fieldErrors } = state;

  return (
    // Remount after each response so inputs show the values the server returned.
    <form
      key={JSON.stringify(state.message)}
      action={formAction}
      className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px] xl:items-start"
    >
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="id" value={id ?? ""} />

      <div className="min-w-0 space-y-5">
        <Panel title="Identitas">
          <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_140px]">
            <TextField
              name="code"
              label={
                kind === "theme"
                  ? "Kode (dipakai di URL galeri)"
                  : "Kode renderer"
              }
              defaultValue={values.code}
              error={fieldErrors.code}
            />
            <TextField
              name="name"
              label="Nama"
              defaultValue={values.name}
              error={fieldErrors.name}
            />
            <TextField
              name="sortOrder"
              type="number"
              inputMode="numeric"
              label="Urutan tampil"
              defaultValue={values.sortOrder}
              error={fieldErrors.sortOrder}
            />
          </div>
        </Panel>

        <Panel
          title={
            kind === "component" ? "Isi & panel editor" : "Template layout"
          }
        >
          {kind === "component" ? (
            <div className="grid gap-4 lg:grid-cols-2">
              <JsonField
                name="defaultProps"
                label="Default props"
                hint="Isi awal saat komponen ditambahkan, mis. { &quot;title&quot;: &quot;Nama &amp; Nama&quot; }."
                defaultValue={values.defaultProps}
                error={fieldErrors.defaultProps}
              />
              <JsonField
                name="propsSchema"
                label="Skema properti (isian panel editor)"
                hint="Jenis isian: text, textarea, url, date, time, datetime, image, select, radio, array."
                defaultValue={values.propsSchema}
                error={fieldErrors.propsSchema}
              />
            </div>
          ) : (
            <JsonField
              name="layoutTemplate"
              label="Template layout"
              hint="Lebih mudah: racik undangan di editor lalu pakai tombol “Simpan sebagai tema”."
              defaultValue={values.layoutTemplate}
              error={fieldErrors.layoutTemplate}
            />
          )}
        </Panel>
      </div>

      <aside className="space-y-5 xl:sticky xl:top-6">
        <Panel title="Pengaturan">
          <div className="-m-2 space-y-1">
            <Checkbox
              name="isActive"
              label="Aktif"
              hint="Dipakai editor dan galeri."
              defaultChecked={values.isActive}
            />
            <Checkbox
              name="availableToCustomers"
              label="Tersedia untuk customer"
              hint="Matikan untuk varian yang hanya dipakai admin."
              defaultChecked={values.availableToCustomers}
            />
            {kind === "component" ? (
              <Checkbox
                name="isAdvancedMedia"
                label="Media lanjutan"
                hint="Video/motion, khusus paket yang mencakupnya."
                defaultChecked={values.isAdvancedMedia}
              />
            ) : null}
          </div>
          <div className="mt-4 space-y-3 border-t border-line pt-4">
            {state.message ? (
              <ActionNotice
                ok={state.message.ok}
                message={state.message.text}
                from={state}
              />
            ) : null}
            <SubmitButton pendingLabel="Menyimpan…">Simpan</SubmitButton>
          </div>
        </Panel>

        {details}

        {kind === "theme" && id ? (
          <Panel title="Hapus tema">
            <p className="mb-3 text-sm text-ink-soft">
              Undangan yang sudah memakai tema ini tidak berubah.
            </p>
            <ConfirmSubmitButton
              formAction={deleteThemeAction}
              variant="danger"
              title="Hapus tema ini?"
              description="Tema dihapus dari perpustakaan dan tidak bisa dipilih lagi. Undangan yang sudah memakai tema ini tidak berubah."
              confirmLabel="Hapus tema"
            >
              Hapus tema
            </ConfirmSubmitButton>
          </Panel>
        ) : null}
      </aside>
    </form>
  );
}
