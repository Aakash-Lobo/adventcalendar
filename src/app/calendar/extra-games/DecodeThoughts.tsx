"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import { answerMatches, normalizeAnswer } from "@/lib/games/extra-logic-more";
import { scramble } from "@/lib/games/extra-logic-new";
import { GameProgress } from "../games/GameHost";
import shared from "../games/games.module.css";
import { AnswerForm } from "./AnswerForm";
import type { ExtraGameProps } from "./ExtraGameHost";
import { PictureIcon } from "./PictureIcon";
import styles from "./decode-thoughts.module.css";

const MISREAD = [
  "“I want to… eat you”? No. Well. No. Try again.",
  "That spells “potato”. I wasn't thinking about potatoes. (I was a little.)",
  "Close, but my brain says no. My heart says “aww, you tried”.",
  "That's not what I was thinking. Although now I am.",
  "Wrong. You've scrambled my thoughts even more.",
  "Nope. My head is a mess, but not THAT kind of mess.",
];

/**
 * Decode my thoughts: a thought bubble full of nonsense. Each scrambled word
 * is tapped back into order; each picture clue is read aloud and typed.
 * Decoded words drop into the sentence below. Wrong decodes get a funny line.
 */
export function DecodeThoughts({ config, text, reduced, media, setHint, mistake, onComplete }: ExtraGameProps<"decode-thoughts">) {
  const thoughts = config.thoughts;
  const puzzles = thoughts.flatMap((t, i) => (t.scramble || t.picture ? [i] : []));
  const [solved, setSolved] = useState<boolean[]>(() => thoughts.map((t) => !t.scramble && !t.picture));
  const [tiles] = useState(() => thoughts.map((t) => (t.scramble ? scramble(t.word) : [])));
  const [picked, setPicked] = useState<number[]>([]);
  const [hinted, setHinted] = useState<number | null>(null);
  const [wrongs, setWrongs] = useState(0);
  const bubbleRef = useRef<HTMLDivElement>(null);
  const current = thoughts.findIndex((_, i) => !solved[i]);
  const finished = current < 0;
  const thought = finished ? undefined : thoughts[current];

  useEffect(() => {
    setHint(finished || hinted === current ? null : () => setHinted(current));
  }, [finished, hinted, current, setHint]);
  useEffect(() => {
    if (!finished) return;
    const id = setTimeout(onComplete, reduced ? 700 : 2000);
    return () => clearTimeout(id);
  }, [finished, reduced, onComplete]);

  function solve() {
    setSolved((s) => s.map((x, i) => x || i === current));
    setPicked([]);
    requestAnimationFrame(() => bubbleRef.current?.querySelector<HTMLElement>("button, input")?.focus({ preventScroll: true }));
  }

  function wrong() {
    mistake(thought?.wrong ?? MISREAD[wrongs % MISREAD.length]);
    setWrongs((w) => w + 1);
  }

  function pick(tile: number) {
    if (!thought || picked.includes(tile)) return;
    const next = [...picked, tile];
    setPicked(next);
    const letters = tiles[current]!;
    if (next.length < letters.length) return;
    const word = next.map((t) => letters[t]).join("");
    if (normalizeAnswer(word) === normalizeAnswer(thought.word)) solve();
    else {
      wrong();
      setTimeout(() => setPicked([]), reduced ? 0 : 450);
    }
  }

  return (
    <div className={styles.decode}>
      <GameProgress
        template={text.decodeProgress}
        values={{ done: puzzles.filter((i) => solved[i]).length, total: puzzles.length }}
      />

      <div className={styles.thinker}>
        <div ref={bubbleRef} className={styles.bubble} data-testid="decode-bubble" data-done={finished || undefined}>
          {thought?.scramble && (
            <div key={current} className={styles.puzzle}>
              <p className={styles.ask}>{text.decodeScramble}</p>
              <p className={styles.built} aria-live="polite" data-testid="decode-built">
                {tiles[current]!.map((_, k) => (
                  <span key={k} className={styles.slot}>
                    {picked[k] !== undefined ? tiles[current]![picked[k]!] : ""}
                  </span>
                ))}
              </p>
              <div className={styles.tiles} role="group" aria-label={text.decodeTiles}>
                {tiles[current]!.map((ch, t) => (
                  <button
                    key={t}
                    type="button"
                    className={styles.tile}
                    disabled={picked.includes(t)}
                    onClick={() => pick(t)}
                    data-testid="decode-tile"
                    data-letter={ch}
                  >
                    {ch}
                  </button>
                ))}
              </div>
              {picked.length > 0 && (
                <button type="button" className={shared.secondary} onClick={() => setPicked([])}>
                  {text.decodeClear}
                </button>
              )}
            </div>
          )}
          {thought?.picture && (
            <div key={current} className={styles.puzzle}>
              <p className={styles.ask}>{text.decodePicture}</p>
              <p className={styles.pictures} aria-hidden="true">
                {thought.picture.map((pic, k) => {
                  const url = typeof pic === "string" ? null : media(pic.file);
                  return (
                    <Fragment key={k}>
                      {k > 0 && <span className={styles.plus}>+</span>}
                      {typeof pic === "string" ? (
                        <svg viewBox="-20 -20 40 40" className={styles.icon} data-icon={pic}>
                          <PictureIcon icon={pic} fill={styles.iconFill!} line={styles.iconLine!} />
                        </svg>
                      ) : url ? (
                        // eslint-disable-next-line @next/next/no-img-element -- a short-lived private media URL
                        <img src={url} alt="" className={`${styles.icon} ${styles.photo}`} data-testid="decode-photo" />
                      ) : (
                        <span className={`${styles.icon} ${styles.photo}`} />
                      )}
                    </Fragment>
                  );
                })}
              </p>
              <p className={styles.srOnly}>{thought.picture.map((pic) => (typeof pic === "string" ? pic : pic.alt)).join(" + ")}</p>
              <AnswerForm
                prompt=""
                label={text.decodeAnswer}
                submit={text.decodeCheck}
                notQuite=""
                onAnswer={(v) => {
                  const ok = answerMatches(v, [thought.word, ...thought.also]);
                  if (ok) solve();
                  else wrong();
                  return ok;
                }}
                testId="decode-answer"
              />
            </div>
          )}
          {finished && (
            <p className={styles.eureka} data-testid="decode-reveal">
              {config.reveal ?? "♥"}
            </p>
          )}
          {hinted === current && thought && (
            <p className={shared.hintText} data-testid="decode-hint">
              {thought.word[0]!.toUpperCase()}…
            </p>
          )}
        </div>
        <span className={styles.puff} aria-hidden="true" />
        <span className={styles.puffSmall} aria-hidden="true" />
        <svg viewBox="0 0 120 90" className={styles.head} aria-hidden="true">
          <path d="M20 90 C 22 66 40 58 60 58 C 80 58 98 66 100 90 Z" className={styles.shoulders} />
          <circle cx="60" cy="34" r="26" className={styles.face} />
          <path d="M34 30 C 34 8 86 8 86 30 C 80 18 66 14 60 22 C 54 14 40 18 34 30 Z" className={styles.hair} />
          <g className={styles.eyes} data-thinking={!finished || undefined}>
            <circle cx="51" cy="36" r="2.6" />
            <circle cx="69" cy="36" r="2.6" />
          </g>
          <path d={finished ? "M50 46 Q 60 54 70 46" : "M53 47 Q 60 45 67 48"} className={styles.mouth} />
          <circle cx="44" cy="44" r="4" className={styles.blush} />
          <circle cx="76" cy="44" r="4" className={styles.blush} />
        </svg>
      </div>

      <p className={styles.sentence} aria-label={text.decodeSentence} data-testid="decode-sentence">
        {thoughts.map((t, i) => (
          <span key={i} className={styles.word} data-solved={solved[i] || undefined} data-current={i === current || undefined}>
            {solved[i] ? t.word : "?".repeat(Math.min(6, Math.max(2, t.word.length)))}
          </span>
        ))}
      </p>
    </div>
  );
}
