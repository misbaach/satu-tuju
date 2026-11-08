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
import { buttonClass } from "@/components/ui/button-styles";
import { ConfirmActionButton } from "@/components/ui/confirm-submit-button";
import { FormAlert } from "@/components/ui/form-alert";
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
  { label: "Mobile", width: 390, Icon: PhoneIcon },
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
  "inline-flex size-11 items-center justify-center rounded-lg text-ink hover:bg-muted disabled:opacity-40";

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
      className="grid grid-cols-4 gap-1 border-b border-line p-3"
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
          className="min-h-11 rounded-full border-2 border-transparent px-2 text-sm text-ink-soft hover:text-ink aria-selected:border-ink aria-selected:bg-gold aria-selected:font-semibold aria-selected:text-ink"
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}

/** Save and the main action, always in reach at the bottom of the settings panel. */
function SaveBar({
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
    <div className="space-y-2 border-t-2 border-ink bg-surface p-3">
      {chrome.result ? (
        <FormAlert tone={chrome.result.ok ? "success" : "error"}>
          {chrome.result.message}
        </FormAlert>
      ) : (
        <p className="text-xs text-ink-soft">{chrome.publishStatus}</p>
      )}
      <div className="flex gap-2">
        <div className="flex-1">
          <ConfirmActionButton
            title="Publikasikan undangan?"
            description="Tamu langsung melihat versi terbaru. Pastikan data, foto, dan tampilan sudah dicek."
            confirmLabel="Ya, publikasikan"
            variant="primary"
            disabled={chrome.isPending}
            onConfirm={() => onPublish(data())}
          >
            {chrome.publishLabel}
          </ConfirmActionButton>
        </div>
        <button
          type="button"
          disabled={chrome.isPending}
          onClick={() => onSave(data())}
          aria-keyshortcuts="Control+S Meta+S"
          title="Simpan draf (Ctrl/⌘ + S)"
          className={`${buttonClass("secondary", "form")} flex-1`}
        >
          {chrome.isPending ? "Memproses…" : "Simpan draf"}
        </button>
      </div>
      <p
        aria-live="polite"
        className={`text-center text-xs ${dirty ? "text-accent" : "text-ink-soft"}`}
      >
        {chrome.isPending
          ? "Menyimpan…"
          : dirty
            ? "Ada perubahan belum disimpan."
            : "Semua perubahan tersimpan."}
      </p>
      <p className="text-center text-xs text-ink-soft">
        Ctrl/⌘ + S menyimpan draf.
      </p>
    </div>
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
    <fieldset className="flex justify-center">
      <legend className="sr-only">Ukuran pratinjau</legend>
      <div className="flex gap-1 rounded-lg border-2 border-ink bg-surface p-1">
        {DEVICES.map((option) => (
          <button
            key={option.label}
            type="button"
            title={option.label}
            aria-label={option.label}
            aria-pressed={option.label === device.label}
            onClick={() => onChange(option)}
            className="inline-flex size-11 items-center justify-center rounded-md text-ink-soft hover:text-ink aria-pressed:bg-gold aria-pressed:text-ink"
          >
            <option.Icon />
          </button>
        ))}
      </div>
    </fieldset>
  );
}

function PreviewBar() {
  const chrome = useEditorChrome();
  const hasPast = usePuck((s) => s.history.hasPast);
  const hasFuture = usePuck((s) => s.history.hasFuture);
  const back = usePuck((s) => s.history.back);
  const forward = usePuck((s) => s.history.forward);
  const getPuck = useGetPuck();
  const saveAsTheme = () => {
    const name = window.prompt("Nama tema baru (mis. Elegan Emas):");
    if (name?.trim()) {
      chrome.saveAsTheme?.(name, getPuck().appState.data);
    }
  };
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-line bg-surface px-4 py-2">
      <span className="text-sm font-semibold text-ink">Pratinjau tampilan</span>
      <div className="min-w-0 flex-1">{chrome.address}</div>
      <div className="flex items-center gap-1">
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
        {chrome.saveAsTheme ? (
          <button
            type="button"
            disabled={chrome.isPending}
            onClick={saveAsTheme}
            className="inline-flex min-h-11 items-center rounded-lg px-3 text-sm text-ink hover:bg-muted disabled:opacity-60"
          >
            Simpan sebagai tema
          </button>
        ) : null}
        <Link
          href={chrome.shareHref}
          className="inline-flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm font-medium text-ink hover:bg-muted"
        >
          Bagikan
          <ShareIcon />
        </Link>
      </div>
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
      <MobileSwitch view={mobileView} onChange={setMobileView} />
      <div className="flex min-h-0 flex-1">
        <aside
          className={`${mobileView === "settings" ? "flex" : "hidden"} w-full shrink-0 flex-col border-r-2 border-ink bg-surface md:flex md:w-[380px]`}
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
          <SaveBar dirty={dirty} onSave={saveDraft} onPublish={publish} />
        </aside>
        <section
          aria-label="Pratinjau"
          className={`${mobileView === "preview" ? "flex" : "hidden"} min-w-0 flex-1 flex-col md:flex`}
        >
          <PreviewBar />
          <div className="py-3">
            <DeviceSwitch device={device} onChange={setDevice} />
          </div>
          <div className="min-h-0 flex-1 overflow-auto px-4 pb-6">
            <div
              // The 2px frame on each side sits outside the device width.
              style={{ width: device.width + 4 }}
              className="mx-auto h-full max-w-full overflow-hidden rounded-2xl border-2 border-ink bg-surface shadow-hard"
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
