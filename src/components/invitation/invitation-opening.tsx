"use client";

import {
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { useFocusTrap } from "@/components/ui/use-focus-trap";
import { EnvelopeIcon, PauseIcon, PlayIcon } from "./icons";
import { INVITATION_OPEN_EVENT } from "./motion-reveal";

/** How long the Full Motion screen takes to lift away (motion.css, inv-curtain). */
const CURTAIN_MS = 1050;

export interface OpeningCover {
  readonly eyebrow: string;
  readonly title: string;
  readonly dateText: string;
}

/**
 * "Buka Undangan" screen (when the theme asks for it) and the background music.
 * Browsers only allow audio after a tap, so the gate's button doubles as "play"; without
 * a gate the music starts on the guest's first tap anywhere.
 */
export function InvitationOpening({
  cover,
  greeting,
  musicUrl,
  buttonText = "Buka Undangan",
  background = null,
  decoration = null,
  animated = false,
}: {
  /** Null when the theme opens directly. */
  readonly cover: OpeningCover | null;
  /** Guest name lines, rendered on the server (or read from the link). */
  readonly greeting: ReactNode;
  readonly musicUrl: string | null;
  readonly buttonText?: string;
  /** "Cover pembuka" photo, rendered on the server. */
  readonly background?: ReactNode;
  /** Falling petals and the like, rendered on the server. */
  readonly decoration?: ReactNode;
  /** Full Motion: the screen lifts away like a curtain instead of vanishing. */
  readonly animated?: boolean;
}) {
  const [isOpen, setIsOpen] = useState(cover === null);
  const [isClosing, setIsClosing] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const audio = useRef<HTMLAudioElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  const play = useCallback(() => {
    audio.current
      ?.play()
      .then(() => setIsPlaying(true))
      .catch(() => setIsPlaying(false));
  }, []);

  const openInvitation = useCallback(() => {
    if (musicUrl) play();
    window.dispatchEvent(new Event(INVITATION_OPEN_EVENT));
    const finish = () => {
      setIsOpen(true);
      window.requestAnimationFrame(() => {
        document.getElementById("invitation-content")?.focus();
      });
    };
    if (
      animated &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      setIsClosing(true);
      window.setTimeout(finish, CURTAIN_MS);
    } else {
      finish();
    }
  }, [animated, musicUrl, play]);

  useFocusTrap(!isOpen && cover !== null, panelRef, {
    onEscape: openInvitation,
    initialFocusRef: buttonRef,
  });

  useEffect(() => {
    if (isOpen) return;
    const { style } = document.documentElement;
    style.overflow = "hidden";
    return () => {
      style.overflow = "";
    };
  }, [isOpen]);

  useEffect(() => {
    if (!musicUrl || cover) return;
    const startOnFirstTap = () => play();
    document.addEventListener("pointerdown", startOnFirstTap, { once: true });
    return () => document.removeEventListener("pointerdown", startOnFirstTap);
  }, [musicUrl, cover, play]);

  return (
    <>
      {isOpen ? null : (
        <div
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-label="Sampul undangan"
          data-part="opening"
          data-state={isClosing ? "closing" : "open"}
          className="fixed inset-0 isolate z-[5] flex flex-col items-center justify-center gap-4 overflow-hidden bg-(--inv-background) px-6 text-center"
        >
          {background ? (
            <>
              <div className="absolute inset-0 -z-20 [&_img]:h-full [&_img]:w-full [&_img]:object-cover">
                {background}
              </div>
              <div className="absolute inset-0 -z-10 bg-(--inv-background)/65" />
            </>
          ) : null}
          {decoration}
          <p
            data-part="opening-eyebrow"
            className="text-sm uppercase tracking-[0.3em] text-(--inv-secondary)"
          >
            {cover?.eyebrow}
          </p>
          <p
            data-part="opening-title"
            className="inv-accent text-5xl leading-tight text-(--inv-primary)"
          >
            {cover?.title}
          </p>
          {cover?.dateText ? (
            <p className="inv-heading text-lg">{cover.dateText}</p>
          ) : null}
          <div
            data-part="opening-card"
            className="mt-6 flex w-full max-w-sm flex-col items-center gap-5 px-6 py-6"
          >
            <div data-part="greeting" className="min-h-14 space-y-1">
              {greeting}
            </div>
            <button
              ref={buttonRef}
              type="button"
              onClick={openInvitation}
              data-part="opening-button"
              className="inline-flex min-h-11 items-center gap-2 rounded-full bg-(--inv-button) px-8 font-medium text-(--inv-button-text)"
            >
              <EnvelopeIcon className="size-5" />
              {buttonText}
            </button>
          </div>
        </div>
      )}
      {musicUrl ? (
        <>
          {/* biome-ignore lint/a11y/useMediaCaption: instrumental background music */}
          <audio ref={audio} src={musicUrl} loop preload="none" />
          <button
            type="button"
            aria-pressed={isPlaying}
            aria-label={isPlaying ? "Hentikan musik" : "Putar musik"}
            onClick={() => {
              if (isPlaying) {
                audio.current?.pause();
                setIsPlaying(false);
              } else {
                play();
              }
            }}
            data-part="music"
            className="fixed right-4 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-[4] flex size-12 items-center justify-center rounded-full bg-(--inv-button) text-(--inv-button-text) shadow-lg sm:bottom-6"
          >
            {isPlaying ? (
              <PauseIcon className="size-6" />
            ) : (
              <PlayIcon className="size-6" />
            )}
          </button>
        </>
      ) : null}
    </>
  );
}
