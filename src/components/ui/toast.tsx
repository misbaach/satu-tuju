"use client";

import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";
import { AlertIcon, CheckIcon, CloseIcon } from "./icons";

type ToastTone = "success" | "error" | "info";

interface ToastItem {
  readonly id: number;
  readonly message: string;
  readonly tone: ToastTone;
}

const ToastContext = createContext<{
  toast: (message: string, tone?: ToastTone) => void;
} | null>(null);

/** A small dark bubble; errors in red. The icon repeats the tone for a quick glance. */
const TONE_CLASSES: Readonly<Record<ToastTone, string>> = {
  success: "bg-ink text-white",
  error: "bg-danger text-white",
  info: "bg-ink text-white",
};

const TONE_ICON: Readonly<Record<ToastTone, ReactNode>> = {
  success: (
    <span className="grid size-6 shrink-0 place-items-center rounded-full bg-success text-white">
      <CheckIcon size={14} />
    </span>
  ),
  error: <AlertIcon size={18} />,
  info: null,
};

/**
 * Short feedback for actions that would otherwise only show a message far from the
 * button. Rendered inside the app shells, never on the public invitation page.
 */
export function ToastProvider({ children }: { readonly children: ReactNode }) {
  const [items, setItems] = useState<readonly ToastItem[]>([]);

  const dismiss = useCallback((id: number) => {
    setItems((current) => current.filter((item) => item.id !== id));
  }, []);

  const toast = useCallback(
    (message: string, tone: ToastTone = "success") => {
      const id = Date.now() + Math.random();
      // The same message twice at once (an effect run twice, a double click) shows once.
      setItems((current) =>
        current.some((item) => item.message === message && item.tone === tone)
          ? current
          : [...current.slice(-2), { id, message, tone }],
      );
      window.setTimeout(() => dismiss(id), 4000);
    },
    [dismiss],
  );

  const value = useMemo(() => ({ toast }), [toast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="false"
        className="pointer-events-none fixed inset-x-0 bottom-24 z-50 flex flex-col items-center gap-2 px-4 lg:bottom-6"
      >
        {items.map((item) => (
          <div
            key={item.id}
            role={item.tone === "error" ? "alert" : "status"}
            className={`toast-in pointer-events-auto flex max-w-md items-center gap-3 rounded-2xl py-2 pr-2 pl-4 text-sm font-medium shadow-[0_8px_24px_rgb(24_20_17/0.22)] ${TONE_CLASSES[item.tone]}`}
          >
            {TONE_ICON[item.tone]}
            <p className="min-w-0 flex-1 leading-snug">{item.message}</p>
            <button
              type="button"
              onClick={() => dismiss(item.id)}
              aria-label="Tutup notifikasi"
              className="inline-flex size-8 shrink-0 items-center justify-center rounded-full text-white/70 transition-colors hover:bg-white/15 hover:text-white"
            >
              <CloseIcon />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const value = useContext(ToastContext);
  if (!value) {
    throw new Error("useToast must be used inside <ToastProvider>.");
  }
  return value;
}

/** The same, or null outside the app shells (e.g. the public pages). */
export function useOptionalToast() {
  return useContext(ToastContext);
}
