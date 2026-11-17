"use client";

import { type RefObject, useCallback, useEffect, useState } from "react";

/**
 * The brief form's draft, kept in this browser until it is saved: switching tabs or
 * closing the page does not lose what was typed. The server only receives it on submit.
 */

type DraftEntry = readonly [name: string, value: string];

/** The saved draft, or nothing when it is missing or not in the expected shape. */
export function parseDraftEntries(raw: string): DraftEntry[] {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.flatMap((entry): DraftEntry[] => {
      if (!Array.isArray(entry) || entry.length !== 2) return [];
      const [name, value] = entry;
      return typeof name === "string" && typeof value === "string"
        ? [[name, value]]
        : [];
    });
  } catch {
    return [];
  }
}

/** The values per field name, in form order (checkbox groups have several). */
export function groupDraftEntries(
  entries: readonly DraftEntry[],
): Map<string, string[]> {
  const byName = new Map<string, string[]>();
  for (const [name, value] of entries) {
    const values = byName.get(name) ?? [];
    values.push(value);
    byName.set(name, values);
  }
  return byName;
}

/** Hidden and file inputs are never part of a draft. */
function holdsDraft(input: HTMLInputElement): boolean {
  return input.type !== "file" && input.type !== "hidden";
}

function isToggle(input: HTMLInputElement): boolean {
  return input.type === "checkbox" || input.type === "radio";
}

/** Sets one control to the draft's values; none clears it (an unticked checkbox). */
function applyDraftControl(control: Element, values: readonly string[]) {
  const last = values.at(-1) ?? "";
  if (control instanceof HTMLInputElement) {
    if (isToggle(control)) {
      control.checked = values.includes(control.value);
    } else if (holdsDraft(control)) {
      control.value = last;
    }
  } else if (control instanceof HTMLTextAreaElement) {
    control.value = last;
  } else if (control instanceof HTMLSelectElement) {
    if (control.multiple) {
      for (const option of Array.from(control.options)) {
        option.selected = values.includes(option.value);
      }
    } else {
      control.value = last;
    }
  }
}

/**
 * Puts the draft into the form. Every control is cleared first: a checkbox the draft
 * left unticked has no entry at all.
 */
function restoreDraft(form: HTMLFormElement, entries: readonly DraftEntry[]) {
  const byName = groupDraftEntries(entries);
  for (const control of Array.from(form.elements)) {
    const name = control.getAttribute("name");
    applyDraftControl(control, (name && byName.get(name)) || []);
  }
}

function readDraft(form: HTMLFormElement): DraftEntry[] {
  const entries: DraftEntry[] = [];
  for (const [name, value] of new FormData(form).entries()) {
    if (typeof value === "string") entries.push([name, value]);
  }
  return entries;
}

/** Puts the saved draft back into the form; false when there is none. */
function putBack(form: HTMLFormElement, key: string): boolean {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(key);
  } catch {
    return false;
  }
  const entries = raw ? parseDraftEntries(raw) : [];
  if (entries.length === 0) return false;
  restoreDraft(form, entries);
  return true;
}

/**
 * Restores the draft on mount, saves it on every change and warns before leaving with
 * unsaved changes. Call it before effects that read the form, so they see the draft.
 */
export function useFormDraft(
  formRef: RefObject<HTMLFormElement | null>,
  key: string,
) {
  const [dirty, setDirty] = useState(false);
  const [restored, setRestored] = useState(false);

  useEffect(() => {
    const form = formRef.current;
    if (form && putBack(form, key)) {
      setRestored(true);
      setDirty(true);
    }
  }, [formRef, key]);

  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  /** Keeps what is in the form now. */
  const save = useCallback(() => {
    const form = formRef.current;
    if (!form) return;
    try {
      window.localStorage.setItem(key, JSON.stringify(readDraft(form)));
    } catch {
      // Private mode or full storage: the form still works, just without drafts.
    }
    setDirty(true);
  }, [formRef, key]);

  /**
   * After a refused save. React resets a form once its action returns, refused or not;
   * this puts back what was typed.
   */
  const reapply = useCallback(() => {
    const form = formRef.current;
    if (form) putBack(form, key);
  }, [formRef, key]);

  /** After a successful save on the server. */
  const clear = useCallback(() => {
    try {
      window.localStorage.removeItem(key);
    } catch {
      // Nothing to clean up.
    }
    setDirty(false);
    setRestored(false);
  }, [key]);

  return { dirty, restored, save, reapply, clear };
}
