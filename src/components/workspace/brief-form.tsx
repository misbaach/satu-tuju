"use client";

import { useRouter } from "next/navigation";
import {
  type ReactNode,
  type Ref,
  useActionState,
  useEffect,
  useRef,
  useState,
} from "react";
import type { FormActionState } from "@/app/_shared/action-state";
import { buttonClass } from "@/components/ui/button-styles";
import { FormAlert } from "@/components/ui/form-alert";
import { SubmitButton } from "@/components/ui/submit-button";
import { useToast } from "@/components/ui/toast";
import type { InvitationBriefInput } from "@/domain/invitation/brief-limits";
import {
  CompletenessPanel,
  countRequired,
  type RequiredCounts,
} from "./brief-form-completeness";
import { useFormDraft } from "./brief-form-draft";
import { fieldLabel, fieldSection } from "./brief-form-errors";
import type { FieldErrors } from "./brief-form-fields";
import {
  AdvancedCard,
  CoupleCard,
  EventsCard,
  eventSlots,
  GiftsCard,
  giftSlots,
  OtherCard,
  RsvpCard,
} from "./brief-form-sections";

const IDLE: FormActionState = {};

/** What the package includes among the optional parts of the data. */
export interface BriefScope {
  readonly loveStory: boolean;
  readonly videoGallery: boolean;
}

const FULL_SCOPE: BriefScope = { loveStory: true, videoGallery: true };

/** "Periksa isian berikut": every field error, linked to its card. */
function ErrorSummary({
  errors,
  ref,
}: {
  readonly errors: FieldErrors;
  readonly ref: Ref<HTMLDivElement>;
}) {
  return (
    <div
      ref={ref}
      tabIndex={-1}
      role="alert"
      className="space-y-1 rounded-2xl border border-danger bg-danger/5 p-4 text-sm text-danger outline-none"
    >
      <p className="font-semibold">Periksa isian berikut:</p>
      <ul className="space-y-1">
        {Object.entries(errors).map(([field, message]) => (
          <li key={field}>
            <a
              href={`#${fieldSection(field)}`}
              className="font-medium underline underline-offset-2"
            >
              {fieldLabel(field)}
            </a>
            : {message}
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * "Data undangan", filled in by the team from what the customer sent over WhatsApp.
 * The guest list itself is kept on the guest page, not here.
 */
export function BriefForm({
  invitationId,
  brief,
  action,
  submitLabel = "Simpan data undangan",
  scope = FULL_SCOPE,
  editorHref,
  aside,
}: {
  readonly invitationId: string;
  readonly brief: InvitationBriefInput;
  readonly action: (
    state: FormActionState,
    formData: FormData,
  ) => Promise<FormActionState>;
  readonly submitLabel?: string;
  /** Parts of the data only some packages use (Love Story, videos). */
  readonly scope?: BriefScope;
  /** "Simpan & lanjut ke Editor": where to go after a successful save. */
  readonly editorHref?: string;
  /** Panels under "Kelengkapan data" (customer, guests). */
  readonly aside?: ReactNode;
}) {
  const [state, formAction] = useActionState(action, IDLE);
  const errors = state.fieldErrors ?? {};
  const hasFieldErrors = Object.keys(errors).length > 0;
  const formRef = useRef<HTMLFormElement>(null);
  const summaryRef = useRef<HTMLDivElement>(null);
  const nextRef = useRef<"stay" | "editor">("stay");
  const router = useRouter();
  const { toast } = useToast();
  // Before the count below, so the first count already sees a restored draft.
  const draft = useFormDraft(formRef, `undangan-brief:${invitationId}`);
  const [counts, setCounts] = useState<RequiredCounts>({});

  useEffect(() => {
    if (formRef.current) setCounts(countRequired(formRef.current));
  }, []);

  // A successful save clears the local draft, then maybe opens the editor.
  const { clear: clearDraft } = draft;
  useEffect(() => {
    if (!state.result?.ok) return;
    clearDraft();
    toast(state.result.message);
    if (nextRef.current === "editor" && editorHref) {
      nextRef.current = "stay";
      router.push(editorHref);
    }
  }, [state.result, clearDraft, toast, editorHref, router]);

  // A refused save keeps what was typed (React reset the form when the action returned).
  const { reapply: reapplyDraft } = draft;
  useEffect(() => {
    if (state === IDLE || state.result?.ok) return;
    reapplyDraft();
    if (formRef.current) setCounts(countRequired(formRef.current));
  }, [state, reapplyDraft]);

  useEffect(() => {
    if (!state.fieldErrors || Object.keys(state.fieldErrors).length === 0) {
      return;
    }
    summaryRef.current?.focus();
    summaryRef.current?.scrollIntoView({ block: "nearest" });
  }, [state.fieldErrors]);

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
      <form
        ref={formRef}
        action={formAction}
        onChange={(event) => {
          draft.save();
          setCounts(countRequired(event.currentTarget));
        }}
        onSubmit={(event) => {
          const submitter = (event.nativeEvent as SubmitEvent).submitter;
          nextRef.current =
            submitter?.getAttribute("data-next") === "editor"
              ? "editor"
              : "stay";
        }}
        className="@container min-w-0 space-y-5"
      >
        <input type="hidden" name="invitationId" value={invitationId} />
        <input
          type="hidden"
          name="eventCount"
          value={eventSlots(brief).length}
        />
        <input type="hidden" name="giftCount" value={giftSlots(brief).length} />
        <input type="hidden" name="guestList" value={brief.guestList} />

        {draft.restored && draft.dirty ? (
          <p
            className="rounded-xl bg-brand-soft/70 px-4 py-2.5 text-sm text-brand-ink"
            aria-live="polite"
          >
            Draf dari perangkat ini dipulihkan. Tekan Simpan agar tersimpan.
          </p>
        ) : null}

        {/* Success shows as a bubble (toast, see the effect above); errors stay here. */}
        {state.result && !state.result.ok ? (
          <FormAlert tone="error">{state.result.message}</FormAlert>
        ) : null}
        {hasFieldErrors ? (
          <ErrorSummary errors={errors} ref={summaryRef} />
        ) : null}

        <CoupleCard brief={brief} errors={errors} counts={counts} />
        <EventsCard brief={brief} errors={errors} counts={counts} />
        <RsvpCard brief={brief} />
        <GiftsCard brief={brief} errors={errors} />
        <AdvancedCard
          brief={brief}
          errors={errors}
          videos={scope.videoGallery}
        />
        <OtherCard brief={brief} errors={errors} loveStory={scope.loveStory} />

        {/* Stays at the bottom of the screen: saving should not need a long scroll. */}
        <div className="sticky bottom-3 z-10 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface px-5 py-4 shadow-[0_8px_24px_rgb(24_20_17/0.08)]">
          <div className="min-w-0" aria-live="polite">
            <p className="text-[15px] font-semibold text-ink">
              {draft.dirty
                ? "Ada perubahan yang belum disimpan"
                : "Belum ada perubahan"}
            </p>
            <p className="text-sm text-ink-soft">
              Isian tersimpan sebagai draf di perangkat ini sampai Anda menekan
              Simpan.
            </p>
          </div>
          <div className="flex w-full flex-wrap gap-2 sm:w-auto">
            <SubmitButton
              variant="secondary"
              pendingLabel="Menyimpan…"
              className="sm:w-auto"
            >
              {submitLabel}
            </SubmitButton>
            {editorHref ? (
              <button
                type="submit"
                data-next="editor"
                className={`${buttonClass("primary")} w-full sm:w-auto`}
              >
                Simpan & lanjut ke Editor →
              </button>
            ) : null}
          </div>
        </div>
      </form>

      <aside className="space-y-4 lg:sticky lg:top-6">
        <CompletenessPanel counts={counts} />
        {aside}
      </aside>
    </div>
  );
}
