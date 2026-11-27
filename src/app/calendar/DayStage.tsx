"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { fillText, type UiText } from "@/lib/calendar-view";
import type { AvailableDay } from "@/lib/contracts/api";
import { fetchMediaUrl } from "./api-client";
import styles from "./calendar.module.css";

export type Stage =
  | { day: number; phase: "loading" | "error" }
  | { day: number; phase: "activity" | "message"; content: AvailableDay };

type Props = {
  stage: Stage;
  text: UiText;
  /** "Not saved yet" banner, shown inside the modal while it is open. */
  banner: ReactNode;
  onClose: () => void;
  onRetryLoad: () => void;
  onSkipToMessage: () => void;
};

/**
 * The day's content stage: a focus-managed modal (background inert, Escape
 * closes). Phase 4 turns it into the drawer zoom; Phase 5 mounts the games.
 */
export function DayStage({ stage, text, banner, onClose, onRetryLoad, onSkipToMessage }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  useEffect(() => {
    if (stage.phase === "message" || stage.phase === "activity") headingRef.current?.focus();
  }, [stage.phase]);

  const content = "content" in stage ? stage.content : null;

  return (
    <dialog
      ref={dialogRef}
      className={styles.stage}
      aria-labelledby="stage-heading"
      data-testid="day-stage"
      data-phase={stage.phase}
      onClose={onClose}
    >
      <button type="button" className={styles.button} onClick={() => dialogRef.current?.close()}>
        {text.backToCalendar}
      </button>
      {banner}

      <h2 id="stage-heading" ref={headingRef} tabIndex={-1} className={styles.stageHeading}>
        {fillText(text.dayLabel, { day: stage.day })}
        {content?.title ? <span className={styles.stageTitle}>{content.title}</span> : null}
      </h2>

      {stage.phase === "loading" && <p role="status">{text.loading}</p>}

      {stage.phase === "error" && (
        <div className={styles.banner} role="alert">
          <span>{text.connectionLost}</span>
          <button type="button" className={styles.button} onClick={onRetryLoad}>
            {text.retry}
          </button>
        </div>
      )}

      {stage.phase === "activity" && content?.game && (
        <div className={styles.activity}>
          {content.game.title && <p>{content.game.title}</p>}
          <button type="button" className={styles.primary} onClick={onSkipToMessage}>
            {text.skipToMessage}
          </button>
        </div>
      )}

      {stage.phase === "message" && content && (
        <article className={styles.message} data-testid="day-message">
          {content.message
            .split(/\n{2,}/)
            .filter((p) => p.trim())
            .map((para, i) => (
              <p key={i}>{para.trim()}</p>
            ))}
          {content.media?.photo && (
            <MediaPhoto day={content.day} {...content.media.photo} />
          )}
          {content.media?.audio && <MediaAudio day={content.day} {...content.media.audio} />}
        </article>
      )}
    </dialog>
  );
}

/** Fetch a 120-second signed URL only once the day is open. */
function useSignedUrl(day: number, file: string) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    void fetchMediaUrl(day, file).then((r) => {
      if (live && r.kind === "ok") setUrl(r.data.url);
    });
    return () => {
      live = false;
    };
  }, [day, file]);
  return url;
}

function MediaPhoto({ day, file, alt, caption }: { day: number; file: string; alt: string; caption?: string }) {
  const url = useSignedUrl(day, file);
  return (
    <figure className={styles.figure}>
      {/* Private signed URL: bypass the shared image optimizer and caches. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {url && <img src={url} alt={alt} className={styles.photo} />}
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  );
}

function MediaAudio({ day, file, label }: { day: number; file: string; label: string }) {
  const url = useSignedUrl(day, file);
  return (
    <p>
      <span>{label}</span>
      {url && <audio controls preload="none" src={url} aria-label={label} />}
    </p>
  );
}
