"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { fillText } from "@/lib/calendar-view";
import { WHACK_SPEEDS } from "@/lib/contracts/extra-games-more";
import { nextPop } from "@/lib/games/extra-logic-more";
import { heartPath } from "../../scene/heart";
import { GameProgress } from "../games/GameHost";
import shared from "../games/games.module.css";
import type { ExtraGameProps } from "./ExtraGameHost";
import styles from "./whack-a-mole.module.css";

const HOLES = 9;
const COLS = 3;
const GAP_MS = 450;
const BOP_MS = 650;

type Up = { hole: number; photo: number; bopped: boolean };

/** Whack-a-mole: your photos pop up from snowy burrows; bop each once to collect its message. Misses don't count. */
export function WhackAMole({ config, text, reduced, media, setHint, onComplete }: ExtraGameProps<"whack-a-mole">) {
  const photos = config.photos;
  const stay = WHACK_SPEEDS[config.speed] * (reduced ? 2 : 1);
  const [started, setStarted] = useState(false);
  const [hit, setHit] = useState<boolean[]>(() => photos.map(() => false));
  const [found, setFound] = useState<number[]>([]); // photos in the order they were bopped
  const [up, setUp] = useState<Up | null>(null);
  const lastHole = useRef<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const finished = found.length === photos.length;
  useEffect(() => () => clearTimeout(timer.current), []);

  useEffect(() => setHint(null), [setHint]);
  useEffect(() => {
    if (!finished) return;
    const id = setTimeout(onComplete, 900);
    return () => clearTimeout(id);
  }, [finished, onComplete]);

  /** Pop the next photo after a short pause; it ducks back down if not bopped in time. */
  function schedule(hits: readonly boolean[], pause: number) {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      const pop = nextPop({ hit: hits, lastHole: lastHole.current }, HOLES);
      if (!pop) return setUp(null);
      lastHole.current = pop.hole;
      setUp({ ...pop, bopped: false });
      timer.current = setTimeout(() => {
        setUp(null);
        schedule(hits, GAP_MS);
      }, stay);
    }, pause);
  }

  function start() {
    setStarted(true);
    schedule(hit, 300);
    requestAnimationFrame(() => refs.current[4]?.focus());
  }

  function bop(hole: number) {
    if (!up || up.hole !== hole || up.bopped) return; // a miss: nothing happens
    const hits = hit.map((h, i) => h || i === up.photo);
    clearTimeout(timer.current);
    setHit(hits);
    setFound((f) => [...f, up.photo]);
    setUp({ ...up, bopped: true });
    timer.current = setTimeout(() => {
      setUp(null);
      schedule(hits, GAP_MS);
    }, BOP_MS);
  }

  function onKey(e: KeyboardEvent, hole: number) {
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -COLS, ArrowDown: COLS }[e.key];
    if (step === undefined) return;
    e.preventDefault();
    refs.current[Math.min(HOLES - 1, Math.max(0, hole + step))]?.focus();
  }

  const latest = found.at(-1);
  const toast = latest === undefined ? undefined : photos[latest];

  return (
    <div className={styles.whack}>
      <GameProgress template={text.whackProgress} values={{ hit: found.length, total: photos.length }} />

      <div className={styles.field} data-started={started || undefined}>
        {Array.from({ length: HOLES }, (_, hole) => {
          const here = up && up.hole === hole ? up : null;
          const photo = here ? photos[here.photo] : undefined;
          const url = photo ? media(photo.file) : null;
          return (
            <button
              key={hole}
              ref={(el) => {
                refs.current[hole] = el;
              }}
              type="button"
              className={styles.hole}
              onPointerDown={(e) => {
                if (e.pointerType !== "mouse" || e.button === 0) bop(hole);
              }}
              onClick={(e) => e.detail === 0 && bop(hole)} // keyboard presses
              onKeyDown={(e) => onKey(e, hole)}
              disabled={!started || finished}
              aria-label={
                photo && !here?.bopped ? fillText(text.whackPhoto, { alt: photo.alt }) : fillText(text.whackHole, { n: hole + 1 })
              }
              data-hole={hole}
              data-up={(here && !here.bopped) || undefined}
              data-bopped={here?.bopped || undefined}
              data-testid="whack-hole"
            >
              <span className={styles.burrow} aria-hidden="true" />
              <span className={styles.pop} aria-hidden="true">
                <span className={styles.frame}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- a short-lived private media URL */}
                  {url ? <img src={url} alt="" /> : <span className={styles.blank} />}
                </span>
              </span>
              <span className={styles.mound} aria-hidden="true" />
              {here?.bopped && (
                <svg viewBox="0 0 60 40" className={styles.sparkle} aria-hidden="true">
                  <path d={heartPath(30, 18, 16)} />
                  <path d="M10 8 l2 5 l5 2 l-5 2 l-2 5 l-2 -5 l-5 -2 l5 -2 Z" />
                  <path d="M50 6 l1.6 4 l4 1.6 l-4 1.6 l-1.6 4 l-1.6 -4 l-4 -1.6 l4 -1.6 Z" />
                </svg>
              )}
            </button>
          );
        })}

        {!started && (
          <div className={styles.startCover}>
            <button type="button" className={shared.primary} onClick={start} data-testid="whack-start">
              {text.whackStart}
            </button>
          </div>
        )}
      </div>

      <div className={styles.toastArea} aria-live="polite">
        {toast && (
          <p key={found.length} className={styles.toast} data-testid="whack-toast">
            {toast.message}
          </p>
        )}
      </div>

      {found.length > 0 && (
        <section className={styles.tray} aria-label={text.whackFound}>
          <p className={styles.trayTitle}>{text.whackFound}</p>
          <ol className={styles.trayList}>
            {found.map((p) => {
              const photo = photos[p]!;
              const url = media(photo.file);
              return (
                <li key={p} className={styles.trayItem}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- a short-lived private media URL */}
                  {url ? <img src={url} alt={photo.alt} /> : <span className={styles.blank} />}
                  <span>{photo.message}</span>
                </li>
              );
            })}
          </ol>
        </section>
      )}
    </div>
  );
}
