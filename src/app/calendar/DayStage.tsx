"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { fillText, type UiText } from "@/lib/calendar-view";
import type { AvailableDay } from "@/lib/contracts/api";
import { isExtraDayGame, type GameConfig, type TreeDecoration } from "@/lib/contracts/games";
import { GameHost } from "./games/GameHost";
import { useSignedUrl } from "./media";
import { MessageBody } from "./MessageBody";
import styles from "./calendar.module.css";

// The letter, loves-me, cassette and jigsaw days share the extra games' frame; loaded only when a day has one.
const ExtraGameHost = dynamic(() => import("./extra-games/ExtraGameHost").then((m) => m.ExtraGameHost));

/**
 * The cassette's recording or the jigsaw's photo, downloaded whole: its signed
 * link lasts only two minutes, which a paused song or a long puzzle would outlive.
 */
function useWholeFileUrl(day: number, file: string | undefined) {
  const signed = useSignedUrl(day, file);
  const [tape, setTape] = useState<{ from: string; url: string } | null>(null);
  useEffect(() => {
    if (!signed) return;
    let live = true;
    let made: string | null = null;
    void fetch(signed)
      .then((r) => (r.ok ? r.blob() : null))
      .then((blob) => {
        if (!blob || !live) return;
        made = URL.createObjectURL(blob);
        setTape({ from: signed, url: made });
      })
      .catch(() => {});
    return () => {
      live = false;
      if (made) URL.revokeObjectURL(made);
    };
  }, [signed]);
  return tape && tape.from === signed ? tape.url : null;
}

export type Stage =
  | { day: number; phase: "loading" | "error" }
  | { day: number; phase: "activity" | "message"; content: AvailableDay };

type Props = {
  stage: Stage;
  text: UiText;
  /** "Not saved yet" banner, shown inside the modal while it is open. */
  banner: ReactNode;
  reduced: boolean;
  /** The selected drawer's current box, the zoom's start and end point. */
  getOrigin: (day: number) => DOMRect | null;
  onClose: () => void;
  onRetryLoad: () => void;
  onSkipToMessage: () => void;
  /** The activity was completed (saved at once); `output` is the tree decoration. */
  onGameComplete: (output?: TreeDecoration) => void;
  /** Leave a completed activity for the message. */
  onReadMessage: () => void;
  /** Play the day's activity again; a completion is never lost. */
  onReplay: () => void;
  /** The day's message became readable (for the reveal chime). */
  onRevealed: () => void;
};

const EASE_OUT = "cubic-bezier(0.16, 1, 0.3, 1)";
const EASE_IN = "cubic-bezier(0.55, 0, 0.75, 0.2)";

/** Transform that maps the dialog's box onto the drawer's box. */
function fromDrawer(dialog: DOMRect, drawer: DOMRect, lift = 1) {
  const dx = drawer.left + drawer.width / 2 - (dialog.left + dialog.width / 2);
  const dy = drawer.top + drawer.height / 2 - (dialog.top + dialog.height / 2);
  const sx = (drawer.width / dialog.width) * lift;
  const sy = (drawer.height / dialog.height) * lift;
  return `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})`;
}

/**
 * The day's content stage. The selected drawer pulls outward and zooms into
 * this focus-managed modal (background inert, Escape or Back reverses the
 * zoom). Text appears and input is enabled only once the zoom has finished.
 */
export function DayStage({
  stage,
  text,
  banner,
  reduced,
  getOrigin,
  onClose,
  onRetryLoad,
  onSkipToMessage,
  onGameComplete,
  onReadMessage,
  onReplay,
  onRevealed,
}: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const surfaceRef = useRef<HTMLDivElement>(null);
  const closingRef = useRef(false);
  const [ready, setReady] = useState(false);
  const day = stage.day;

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || dialog.open) return;
    dialog.showModal();
    const origin = getOrigin(day);
    const box = dialog.getBoundingClientRect();
    const anim =
      reduced || !origin
        ? dialog.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, easing: "ease-out" })
        : dialog.animate(
            [
              { transform: fromDrawer(box, origin), offset: 0, easing: "ease-out" },
              { transform: fromDrawer(box, origin, 1.14), offset: 0.26, easing: EASE_OUT },
              { transform: "none", offset: 1 },
            ],
            { duration: 600 },
          );
    anim.onfinish = () => setReady(true);
    // Close too, so a re-run (React Strict Mode in development) reopens and zooms again.
    return () => {
      anim.cancel();
      dialog.close();
    };
    // Runs once per stage: the zoom starts from the drawer that opened it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const requestClose = useCallback(() => {
    const dialog = dialogRef.current;
    if (!dialog || closingRef.current) return;
    closingRef.current = true;
    setReady(false);
    const origin = getOrigin(day);
    const finish = () => {
      dialog.close();
      onClose();
    };
    if (reduced || !origin) {
      dialog.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 140, easing: "ease-in" }).onfinish = finish;
      return;
    }
    const box = dialog.getBoundingClientRect();
    dialog.animate(
      [{ transform: "none" }, { transform: fromDrawer(box, origin, 1.06), offset: 0.75 }, { transform: fromDrawer(box, origin) }],
      { duration: 460, easing: EASE_IN, fill: "forwards" },
    ).onfinish = finish;
  }, [day, getOrigin, onClose, reduced]);

  const readable = ready && (stage.phase === "message" || stage.phase === "activity");
  useEffect(() => {
    if (!readable) return;
    // Moving between the game and the message starts again at the top.
    surfaceRef.current?.scrollTo({ top: 0 });
    headingRef.current?.focus({ preventScroll: true });
  }, [readable, stage.phase]);
  useEffect(() => {
    if (ready && stage.phase === "message") onRevealed();
    // Chime once per reveal.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, stage.phase]);

  const content = "content" in stage ? stage.content : null;
  const game = content?.game;
  const wholeFile = game?.type === "cassette" ? game.audio.file : game?.type === "jigsaw" ? game.photo.file : undefined;
  const wholeUrl = useWholeFileUrl(day, wholeFile);

  return (
    <dialog
      ref={dialogRef}
      className={styles.stage}
      aria-labelledby="stage-heading"
      data-testid="day-stage"
      data-phase={stage.phase}
      data-ready={ready || undefined}
      onCancel={(e) => {
        e.preventDefault();
        requestClose();
      }}
    >
      <div className={styles.stageFrame}>
        <div ref={surfaceRef} className={styles.stageSurface}>
          <div className={styles.stageBar}>
            <button type="button" className={styles.back} onClick={requestClose}>
              <svg viewBox="0 0 24 24" className={styles.icon} aria-hidden="true">
                <path d="M15 5l-7 7 7 7" />
              </svg>
              {text.backToCalendar}
            </button>
          </div>
          {banner}

          <div className={styles.stageBody} inert={!ready}>
            <h2 id="stage-heading" ref={headingRef} tabIndex={-1} className={styles.stageHeading}>
              <span className={styles.stageDay}>{fillText(text.dayLabel, { day })}</span>
              {content?.title ? <span className={styles.stageTitle}>{content.title}</span> : null}
            </h2>
            <span className={styles.rule} aria-hidden="true" />

            {stage.phase === "loading" && (
              <p role="status" className={styles.loading}>
                {text.loading}
              </p>
            )}

            {stage.phase === "error" && (
              <div className={styles.banner} role="alert">
                <span>{text.connectionLost}</span>
                <button type="button" className={styles.button} onClick={onRetryLoad}>
                  {text.retry}
                </button>
              </div>
            )}

            {stage.phase === "activity" && content?.game && isExtraDayGame(content.game) && (
              <ExtraGameHost
                config={content.game}
                reduced={reduced}
                media={(file) => (file === wholeFile ? wholeUrl : null)}
                onComplete={onGameComplete}
                onSkip={onSkipToMessage}
                onReadMessage={onReadMessage}
              />
            )}

            {stage.phase === "activity" && content?.game && !isExtraDayGame(content.game) && (
              <GameHost
                content={content as AvailableDay & { game: GameConfig }}
                text={text}
                reduced={reduced}
                onComplete={onGameComplete}
                onSkip={onSkipToMessage}
                onReadMessage={onReadMessage}
              />
            )}

            {stage.phase === "message" && content && (
              <article className={styles.message} data-testid="day-message">
                <MessageBody source={content.message} />
                {content.media?.photo && <MediaPhoto day={content.day} {...content.media.photo} />}
                {content.media?.audio && <MediaAudio day={content.day} {...content.media.audio} />}
                {content.game && (
                  <p className={styles.activity}>
                    <button type="button" className={styles.button} onClick={onReplay}>
                      {text.replay}
                    </button>
                  </p>
                )}
              </article>
            )}
          </div>
        </div>
      </div>
    </dialog>
  );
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
