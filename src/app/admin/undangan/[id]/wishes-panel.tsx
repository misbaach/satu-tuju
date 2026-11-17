"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState, useTransition } from "react";
import type {
  WishAction,
  WishEntry,
} from "@/application/guest/wish-repository";
import type { WishBook } from "@/application/guest/wish-service";
import { ActionNotice } from "@/components/ui/action-notice";
import { BUTTON_CLASSES } from "@/components/ui/button-styles";
import { formatDateTime } from "@/components/ui/format";
import { SubmitButton } from "@/components/ui/submit-button";
import { Panel } from "../../admin-ui";
import {
  moderateWishesAction,
  saveWishModerationAction,
  type WishesActionState,
} from "./wishes-actions";

const IDLE: WishesActionState = {};

const DANGER_BUTTON =
  "inline-flex min-h-11 items-center rounded-lg border-2 border-ink bg-surface px-4 text-sm font-semibold text-danger disabled:opacity-50";

/** "Tinjau setiap ucapan sebelum ditampilkan". */
function WishModerationToggle({
  invitationId,
  moderated,
}: {
  readonly invitationId: string;
  readonly moderated: boolean;
}) {
  const [state, action] = useActionState(saveWishModerationAction, IDLE);
  const router = useRouter();
  useEffect(() => {
    if (state.result?.ok) router.refresh();
  }, [state, router]);
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="invitationId" value={invitationId} />
      <label className="flex min-h-11 items-center gap-2 text-sm text-ink">
        <input
          type="checkbox"
          name="moderated"
          defaultChecked={moderated}
          className="size-5 accent-ink"
        />
        Tinjau setiap ucapan sebelum ditampilkan
      </label>
      <div className="w-56">
        <SubmitButton variant="secondary" pendingLabel="Menyimpan…">
          Simpan pengaturan
        </SubmitButton>
      </div>
      {state.result ? (
        <ActionNotice
          ok={state.result.ok}
          message={state.result.message}
          from={state}
        />
      ) : null}
    </form>
  );
}

function WishRow({
  wish,
  checked,
  onToggle,
}: {
  readonly wish: WishEntry;
  readonly checked: boolean;
  readonly onToggle: (checked: boolean) => void;
}) {
  return (
    <li className="flex gap-3 py-3">
      <label className="flex min-h-11 min-w-11 cursor-pointer items-center justify-center">
        <input
          type="checkbox"
          checked={checked}
          onChange={(event) => onToggle(event.target.checked)}
          className="size-5 accent-ink"
        />
        <span className="sr-only">Pilih ucapan dari {wish.guestName}</span>
      </label>
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-semibold text-ink">{wish.guestName}</p>
          <span className="text-xs text-ink-soft">
            {formatDateTime(wish.createdAt)}
          </span>
          <span
            className={`rounded-full border border-ink px-2 py-0.5 text-xs font-semibold ${
              wish.published
                ? "bg-status-ok-soft text-ink"
                : "bg-status-warn-soft text-ink"
            }`}
          >
            {wish.published ? "Tampil" : "Menunggu tinjauan"}
          </span>
        </div>
        <p className="text-sm whitespace-pre-line text-ink">{wish.message}</p>
      </div>
    </li>
  );
}

function WishModerationList({
  invitationId,
  wishes,
}: {
  readonly invitationId: string;
  readonly wishes: readonly WishEntry[];
}) {
  const [result, setResult] = useState<WishesActionState>({});
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const [pending, startModerate] = useTransition();
  const router = useRouter();
  const chosen = wishes.filter((wish) => selected.has(wish.id));
  const allChosen = wishes.length > 0 && chosen.length === wishes.length;

  const toggle = (id: string, on: boolean) =>
    setSelected((current) => {
      const next = new Set(current);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });

  const run = (action: WishAction) => {
    if (action === "delete") {
      const question = `Hapus ${chosen.length} ucapan yang dipilih?`;
      if (!window.confirm(question)) return;
    }
    startModerate(async () => {
      setResult(
        await moderateWishesAction(
          invitationId,
          action,
          chosen.map((wish) => wish.id),
        ),
      );
      setSelected(new Set());
      router.refresh();
    });
  };

  if (wishes.length === 0) {
    return <p className="mt-3 text-sm text-ink-soft">Belum ada ucapan.</p>;
  }

  return (
    <>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
        <label className="flex min-h-11 items-center gap-2 text-sm text-ink">
          <input
            type="checkbox"
            checked={allChosen}
            onChange={(event) =>
              setSelected(
                event.target.checked
                  ? new Set(wishes.map((wish) => wish.id))
                  : new Set(),
              )
            }
            className="size-5 accent-ink"
          />
          Pilih semua
        </label>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={chosen.length === 0 || pending}
            onClick={() => run("publish")}
            className={`${BUTTON_CLASSES.secondary} disabled:opacity-50`}
          >
            Tampilkan
          </button>
          <button
            type="button"
            disabled={chosen.length === 0 || pending}
            onClick={() => run("delete")}
            className={DANGER_BUTTON}
          >
            Hapus
          </button>
        </div>
      </div>
      {result.result ? (
        <ActionNotice
          ok={result.result.ok}
          message={result.result.message}
          from={result}
        />
      ) : null}
      <ul className="mt-3 divide-y divide-line">
        {wishes.map((wish) => (
          <WishRow
            key={wish.id}
            wish={wish}
            checked={selected.has(wish.id)}
            onToggle={(on) => toggle(wish.id, on)}
          />
        ))}
      </ul>
    </>
  );
}

export function WishesPanel({
  invitationId,
  book,
}: {
  readonly invitationId: string;
  readonly book: WishBook;
}) {
  return (
    <Panel title="Ucapan pernikahan">
      <WishModerationToggle
        invitationId={invitationId}
        moderated={book.moderated}
      />
      <WishModerationList invitationId={invitationId} wishes={book.wishes} />
    </Panel>
  );
}
