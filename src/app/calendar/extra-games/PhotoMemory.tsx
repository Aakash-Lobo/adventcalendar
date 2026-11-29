"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { fillText } from "@/lib/calendar-view";
import { hideMiss, memoryDone, memoryStart, pairDeck, turnCard } from "@/lib/games/extra-logic";
import { heartPath } from "../../scene/heart";
import { GameProgress } from "../games/GameHost";
import shared from "../games/games.module.css";
import type { ExtraGameProps } from "./ExtraGameHost";
import styles from "./extra-games.module.css";

const MISS_MS = 800;
const PEEK_MS = 1200;
const COLS = 4;

/** Photo memory: 4–8 pairs of your own photos; turn two cards at a time, any number of turns. */
export function PhotoMemory({ config, text, media, setHint, onComplete }: ExtraGameProps<"photo-memory">) {
  const pairs = config.pairs;
  const [deck] = useState(() => pairDeck(pairs.length));
  const [state, setState] = useState(memoryStart);
  const [peek, setPeek] = useState<number | null>(null);
  const [caption, setCaption] = useState<string | null>(null);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const finished = memoryDone(state, pairs.length);
  useEffect(() => {
    if (!finished) return;
    const id = setTimeout(onComplete, 700);
    return () => clearTimeout(id);
  }, [finished, onComplete]);

  // Hint: briefly show one pair that has not been found yet.
  useEffect(() => {
    const remaining = deck.find((pair, i) => !state.matched.includes(pair) && !state.up.includes(i));
    if (finished || peek !== null || state.up.length === 2 || remaining === undefined) return setHint(null);
    setHint(() => {
      setPeek(remaining);
      timers.current.push(setTimeout(() => setPeek(null), PEEK_MS));
    });
  }, [deck, state, peek, finished, setHint]);

  function flip(i: number) {
    const { state: next, result } = turnCard(state, deck, i);
    if (result === "ignored") return;
    setState(next);
    if (result === "miss") timers.current.push(setTimeout(() => setState(hideMiss), MISS_MS));
    if (result === "match") setCaption(pairs[deck[i]!]!.caption ?? null);
  }

  function onKey(e: KeyboardEvent, i: number) {
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -COLS, ArrowDown: COLS }[e.key];
    if (step === undefined) return;
    e.preventDefault();
    refs.current[Math.min(deck.length - 1, Math.max(0, i + step))]?.focus();
  }

  return (
    <>
      <GameProgress
        template={text.photoMemoryProgress}
        values={{ found: state.matched.length, total: pairs.length, moves: state.moves }}
      />
      <div className={shared.memoryGrid}>
        {deck.map((pair, i) => {
          const photo = pairs[pair]!;
          const isMatched = state.matched.includes(pair);
          const shown = isMatched || state.up.includes(i) || peek === pair;
          const url = media(photo.file);
          return (
            <button
              key={i}
              ref={(el) => {
                refs.current[i] = el;
              }}
              type="button"
              className={shared.memoryCard}
              data-up={shown || undefined}
              data-matched={isMatched || undefined}
              data-peek={peek === pair || undefined}
              data-pair={pair}
              aria-label={`${fillText(text.photoMemoryCard, { n: i + 1 })}, ${shown ? photo.alt : text.photoMemoryFaceDown}`}
              aria-disabled={isMatched || undefined}
              onClick={() => flip(i)}
              onKeyDown={(e) => onKey(e, i)}
            >
              <span className={`${shared.memoryInner} ${styles.flip}`} aria-hidden="true">
                <span className={shared.memoryBack}>
                  <svg viewBox="-12 -12 24 24">
                    <circle r="10" className={shared.memoryBackRing} />
                    <path d={heartPath(0, 0.6, 12)} className={shared.memoryBackHeart} />
                  </svg>
                </span>
                <span className={shared.memoryFront}>
                  {/* Private media: bypass the shared image optimizer, as the original games do. */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {url ? <img src={url} alt="" className={shared.fill} draggable={false} /> : <span className={shared.fill} />}
                </span>
              </span>
            </button>
          );
        })}
      </div>
      <p className={styles.caption} aria-live="polite" data-testid="memory-caption">
        {caption}
      </p>
    </>
  );
}
