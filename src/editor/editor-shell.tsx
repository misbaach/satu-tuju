"use client";

import { type Data, Puck, useGetPuck } from "@puckeditor/core";
import Link from "next/link";
import {
  type ReactNode,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { ActionNotice } from "@/components/ui/action-notice";
import { buttonClass } from "@/components/ui/button-styles";
import { ConfirmActionButton } from "@/components/ui/confirm-submit-button";
import { useTabRoving } from "@/components/ui/use-tab-roving";
import { useEditorChrome, usePuck } from "./editor-chrome";
import {
  DesktopIcon,
  PhoneIcon,
  RedoIcon,
  ShareIcon,
  TabletIcon,
  UndoIcon,
} from "./editor-icons";
import { AppearanceTab } from "./panels/appearance-tab";
import { ArrangementTab } from "./panels/arrangement-tab";
import { ColorTab } from "./panels/color-tab";
import { TypographyTab } from "./panels/typography-tab";

export const DEVICES = [
  { label: "Desktop", width: 1280, Icon: DesktopIcon },
  { label: "Tablet", width: 768, Icon: TabletIcon },
  { label: "Ponsel", width: 390, Icon: PhoneIcon },
] as const;
type Device = (typeof DEVICES)[number];

const TABS = [
  { key: "appearance", label: "Tampilan", Panel: AppearanceTab },
  { key: "arrangement", label: "Susunan", Panel: ArrangementTab },
  { key: "color", label: "Warna", Panel: ColorTab },
  { key: "type", label: "Tipografi", Panel: TypographyTab },
] as const;
type TabKey = (typeof TABS)[number]["key"];
const TAB_KEYS = TABS.map((tab) => tab.key);

const ICON_BUTTON =
  "inline-flex size-11 items-center justify-center rounded-xl border border-line bg-surface text-ink hover:bg-paper disabled:opacity-40";

function SettingsTabs({
  current,
  onChange,
  baseId,
}: {
  readonly current: TabKey;
  readonly onChange: (tab: TabKey) => void;
  readonly baseId: string;
}) {
  const tabsRef = useRef<Array<HTMLButtonElement | null>>([]);
  const onKeyDown = useTabRoving({
    values: TAB_KEYS,
    current,
    onSelect: onChange,
    tabsRef,
  });
  return (
    <div
      role="tablist"
      aria-label="Atur tampilan"
      className="flex gap-1 border-b border-line px-3 py-3"
    >
      {TABS.map((tab, index) => (
        <button
          key={tab.key}
          ref={(node) => {
            tabsRef.current[index] = node;
          }}
          type="button"
          role="tab"
          id={`${baseId}-${tab.key}`}
          aria-selected={tab.key === current}
          aria-controls={`${baseId}-panel`}
          tabIndex={tab.key === current ? 0 : -1}
          onKeyDown={onKeyDown}
          onClick={() => onChange(tab.key)}
          className="min-h-11 flex-1 rounded-full px-3 text-[15px] text-ink-soft hover:text-ink aria-selected:bg-ink aria-selected:font-semibold aria-selected:text-white"
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}

/** "Ctrl S" or "⌘S", read after mounting (the server does not know the device). */
function useSaveShortcut(): string {
  const [shortcut, setShortcut] = useState("Ctrl S");
  useEffect(() => {
    if (/Mac|iPhone|iPad/.test(navigator.platform)) setShortcut("⌘S");
  }, []);
  return shortcut;
}

/** Saved, saving, or not yet: one chip, always in sight. */
function SaveState({ dirty }: { readonly dirty: boolean }) {
  const chrome = useEditorChrome();
  const shortcut = useSaveShortcut();
  const [label, tone] = chrome.isPending
    ? ["Menyimpan…", "bg-muted text-ink-soft"]
    : dirty
      ? ["Belum disimpan", "bg-brand-soft text-brand-ink"]
      : [`Draf tersimpan · ${shortcut}`, "bg-status-ok-pale text-success"];
  return (
    <span
      aria-live="polite"
      title={`${chrome.publishStatus}. Ctrl/⌘ + S menyimpan draf.`}
      className={`inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 text-sm font-medium whitespace-nowrap ${tone}`}
    >
      <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
      {label}
    </span>
  );
}

/**
 * The editor's top bar (see the admin mockups): back and steps on the left; the save
 * state, the data warning, "Simpan draf" and "Publikasikan" on the right.
 */
function TopBar({
  dirty,
  onSave,
  onPublish,
}: {
  readonly dirty: boolean;
  readonly onSave: (data: Data) => void;
  readonly onPublish: (data: Data) => void;
}) {
  const chrome = useEditorChrome();
  const getPuck = useGetPuck();
  const data = () => getPuck().appState.data;
  return (
    <header className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line bg-surface px-4 py-3">
      <div className="flex min-w-0 flex-1 items-center gap-4">
        {chrome.navigation}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <SaveState dirty={dirty} />
        {chrome.notice}
        <button
          type="button"
          disabled={chrome.isPending}
          onClick={() => onSave(data())}
          aria-keyshortcuts="Control+S Meta+S"
          className={buttonClass("secondary")}
        >
          Simpan draf
        </button>
        <ConfirmActionButton
          title="Publikasikan undangan?"
          description="Tamu langsung melihat versi terbaru. Pastikan data, foto, dan tampilan sudah dicek."
          confirmLabel="Ya, publikasikan"
          variant="primary"
          size="md"
          disabled={chrome.isPending}
          onConfirm={() => onPublish(data())}
        >
          {chrome.publishLabel}
        </ConfirmActionButton>
      </div>
      {chrome.result && !chrome.result.ok ? (
        <div className="basis-full">
          <ActionNotice
            ok={chrome.result.ok}
            message={chrome.result.message}
            from={chrome.result}
          />
        </div>
      ) : chrome.result ? (
        // Success: a bubble (ActionNotice turns it into a toast).
        <ActionNotice
          ok={chrome.result.ok}
          message={chrome.result.message}
          from={chrome.result}
        />
      ) : null}
    </header>
  );
}

function DeviceSwitch({
  device,
  onChange,
}: {
  readonly device: Device;
  readonly onChange: (device: Device) => void;
}) {
  return (
    <fieldset>
      <legend className="sr-only">Ukuran pratinjau</legend>
      <div className="flex gap-1 rounded-xl border border-line bg-surface p-1">
        {DEVICES.map((option) => (
          <button
            key={option.label}
            type="button"
            aria-pressed={option.label === device.label}
            onClick={() => onChange(option)}
            className="inline-flex min-h-9 items-center rounded-lg px-3.5 text-sm text-ink hover:bg-paper aria-pressed:bg-brand aria-pressed:font-semibold"
          >
            {option.label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

/** "⋯": the rarely used tools (save the layout as a new theme). */
function MoreMenu() {
  const chrome = useEditorChrome();
  const getPuck = useGetPuck();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (event: MouseEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);
  if (!chrome.saveAsTheme) return null;
  const saveAsTheme = () => {
    setOpen(false);
    const name = window.prompt("Nama tema baru (mis. Elegan Emas):");
    if (name?.trim()) {
      chrome.saveAsTheme?.(name, getPuck().appState.data);
    }
  };
  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label="Lainnya"
        className={ICON_BUTTON}
      >
        <span aria-hidden="true" className="text-lg leading-none">
          ⋯
        </span>
      </button>
      {open ? (
        <div
          role="menu"
          className="absolute right-0 z-30 mt-2 w-56 rounded-2xl border border-line bg-surface p-2 shadow-[0_12px_32px_rgb(24_20_17/0.14)]"
        >
          <button
            type="button"
            role="menuitem"
            disabled={chrome.isPending}
            onClick={saveAsTheme}
            className="flex min-h-10 w-full items-center rounded-lg px-3 text-left text-sm text-ink hover:bg-paper disabled:opacity-60"
          >
            Simpan sebagai tema baru
          </button>
        </div>
      ) : null}
    </div>
  );
}

/** Above the preview: undo, redo, the device, the link, and sharing. */
function PreviewBar({
  device,
  onDevice,
}: {
  readonly device: Device;
  readonly onDevice: (device: Device) => void;
}) {
  const chrome = useEditorChrome();
  const hasPast = usePuck((s) => s.history.hasPast);
  const hasFuture = usePuck((s) => s.history.hasFuture);
  const back = usePuck((s) => s.history.back);
  const forward = usePuck((s) => s.history.forward);
  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-line bg-surface px-4 py-3">
      <button
        type="button"
        onClick={back}
        disabled={!hasPast}
        aria-label="Urungkan"
        title="Urungkan"
        className={ICON_BUTTON}
      >
        <UndoIcon />
      </button>
      <button
        type="button"
        onClick={forward}
        disabled={!hasFuture}
        aria-label="Ulangi"
        title="Ulangi"
        className={ICON_BUTTON}
      >
        <RedoIcon />
      </button>
      <div className="mx-auto">
        <DeviceSwitch device={device} onChange={onDevice} />
      </div>
      <div className="min-w-56 flex-1 xl:max-w-sm">{chrome.address}</div>
      <Link
        href={chrome.shareHref}
        className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line bg-surface px-4 text-sm font-medium text-ink hover:bg-paper"
      >
        Bagikan
        <ShareIcon />
      </Link>
      <MoreMenu />
    </div>
  );
}

/** Phones: one of the two halves at a time. */
function MobileSwitch({
  view,
  onChange,
}: {
  readonly view: "settings" | "preview";
  readonly onChange: (view: "settings" | "preview") => void;
}) {
  const options = [
    { key: "settings", label: "Atur" },
    { key: "preview", label: "Pratinjau" },
  ] as const;
  return (
    <div className="grid grid-cols-2 gap-1 border-b border-line bg-surface p-2 md:hidden">
      {options.map((option) => (
        <button
          key={option.key}
          type="button"
          aria-pressed={view === option.key}
          onClick={() => onChange(option.key)}
          className="min-h-11 rounded-lg text-sm text-ink-soft aria-pressed:bg-ink aria-pressed:font-semibold aria-pressed:text-white"
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

/**
 * "Atur Tampilan": settings on the left (Tampilan · Susunan · Warna · Tipografi, with Save
 * at the bottom), the live preview on the right. Built from Puck's parts, so editing,
 * drag and drop and undo are Puck's own.
 */
export function EditorShell({ children }: { readonly children?: ReactNode }) {
  const chrome = useEditorChrome();
  const getPuck = useGetPuck();
  const [tab, setTab] = useState<TabKey>("appearance");
  const [device, setDevice] = useState<Device>(DEVICES[2]);
  const [mobileView, setMobileView] = useState<"settings" | "preview">(
    "settings",
  );
  const baseId = useId();
  const selectedIndex = usePuck((s) => s.appState.ui.itemSelector?.index);
  const currentData = usePuck((s) => s.appState.data);
  const signature = useMemo(() => JSON.stringify(currentData), [currentData]);
  const [savedSignature, setSavedSignature] = useState(signature);
  const [lastResult, setLastResult] = useState(chrome.result);
  const pendingSignatureRef = useRef<string | null>(null);
  const dirty = signature !== savedSignature;

  const saveDraft = (data: Data) => {
    pendingSignatureRef.current = JSON.stringify(data);
    chrome.saveDraft(data);
  };
  const publish = (data: Data) => {
    pendingSignatureRef.current = JSON.stringify(data);
    chrome.publish(data);
  };
  const saveDraftRef = useRef(saveDraft);
  saveDraftRef.current = saveDraft;

  // Clicking a section in the preview opens it in "Susunan".
  useEffect(() => {
    if (selectedIndex !== undefined) {
      setTab("arrangement");
    }
  }, [selectedIndex]);

  // A successful save makes the current layout the clean baseline.
  useEffect(() => {
    if (!chrome.result || chrome.result === lastResult) return;
    setLastResult(chrome.result);
    if (chrome.result.ok && pendingSignatureRef.current === signature) {
      setSavedSignature(signature);
    }
    pendingSignatureRef.current = null;
  }, [chrome.result, lastResult, signature]);

  // Autosave the draft after a short pause; publishing stays explicit.
  useEffect(() => {
    if (!dirty || chrome.isPending) return;
    const timer = window.setTimeout(() => {
      pendingSignatureRef.current = signature;
      saveDraftRef.current(getPuck().appState.data);
    }, 2500);
    return () => window.clearTimeout(timer);
  }, [dirty, chrome.isPending, signature, getPuck]);

  // Browser-level guard for a refresh/close with unsaved work.
  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  // The shortcut editors share: Ctrl/⌘ + S saves the draft without leaving the canvas.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        if (!chrome.isPending) {
          pendingSignatureRef.current = signature;
          saveDraftRef.current(getPuck().appState.data);
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [chrome.isPending, getPuck, signature]);

  const active = TABS.find((item) => item.key === tab) ?? TABS[0];
  return (
    <div className="editor-shell flex h-full min-h-0 flex-col bg-paper">
      <TopBar dirty={dirty} onSave={saveDraft} onPublish={publish} />
      <MobileSwitch view={mobileView} onChange={setMobileView} />
      <div className="flex min-h-0 flex-1">
        <aside
          className={`${mobileView === "settings" ? "flex" : "hidden"} w-full shrink-0 flex-col border-r border-line bg-surface md:flex md:w-[380px]`}
        >
          <SettingsTabs current={tab} onChange={setTab} baseId={baseId} />
          <div
            role="tabpanel"
            id={`${baseId}-panel`}
            aria-labelledby={`${baseId}-${tab}`}
            className="min-h-0 flex-1 overflow-y-auto"
          >
            <active.Panel />
          </div>
        </aside>
        <section
          aria-label="Pratinjau"
          className={`${mobileView === "preview" ? "flex" : "hidden"} min-w-0 flex-1 flex-col md:flex`}
        >
          <PreviewBar device={device} onDevice={setDevice} />
          <div className="min-h-0 flex-1 overflow-auto px-4 pt-5 pb-6">
            <div
              // The 1px frame on each side sits outside the device width.
              style={{ width: device.width + 2 }}
              className="mx-auto h-full max-w-full overflow-hidden rounded-[28px] border border-line bg-surface shadow-[0_18px_48px_rgb(24_20_17/0.12)]"
            >
              <Puck.Preview />
            </div>
          </div>
        </section>
      </div>
      {children}
    </div>
  );
}
