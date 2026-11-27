"use client";

import { useEffect, useRef, useState } from "react";
import { fillText } from "@/lib/calendar-view";
import type { GameConfig } from "@/lib/contracts/games";
import { memoryDeck } from "@/lib/games/logic";
import { heartPath } from "../../scene/heart";
import { useSignedUrl } from "../media";
import { GameProgress, type GameProps } from "./GameHost";
import { Illustration, ILLUSTRATION_LABEL } from "./Illustration";
import styles from "./games.module.css";

type Config = Extract<GameConfig, { type: "memory" }>;
type Face = Config["cards"][number];

const MISMATCH_MS = 950;
const PEEK_MS = 1300;

/** Memory matching: four pairs, any number of turns. */
export function Memory({ config, day, text, setHint, onComplete }: GameProps<Config>) {
  const pairs = config.cards.length;
  const [deck] = useState(() => memoryDeck(pairs));
  const [up, setUp] = useState<number[]>([]);
  const [matched, setMatched] = useState<number[]>([]);
  const [peek, setPeek] = useState<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const finished = matched.length === pairs;
  useEffect(() => {
    if (!finished) return;
    const id = setTimeout(() => onComplete(), 600);
    return () => clearTimeout(id);
  }, [finished, onComplete]);

  // Hint: briefly show one pair that has not been found yet.
  useEffect(() => {
    const remaining = deck.find((c) => !matched.includes(c.pair) && !up.includes(deck.indexOf(c)));
    if (finished || peek !== null || up.length === 2 || !remaining) return setHint(null);
    setHint(() => {
      setPeek(remaining.pair);
      setTimeout(() => setPeek(null), PEEK_MS);
    });
  }, [deck, matched, up, peek, finished, setHint]);

  function flip(i: number) {
    const card = deck[i]!;
    if (matched.includes(card.pair) || up.includes(i) || up.length === 2) return;
    const next = [...up, i];
    setUp(next);
    if (next.length < 2) return;
    const [a, b] = next.map((k) => deck[k]!);
    if (a!.pair === b!.pair) {
      setMatched((m) => [...m, a!.pair]);
      setUp([]);
    } else {
      timer.current = setTimeout(() => setUp([]), MISMATCH_MS);
    }
  }

  const label = (face: Face) => ("file" in face ? face.alt : text[ILLUSTRATION_LABEL[face.illustration]]);

  return (
    <>
      <GameProgress template={text.memoryProgress} values={{ found: matched.length, total: pairs }} />
      <div className={styles.memoryGrid}>
        {deck.map((card, i) => {
          const face = config.cards[card.pair]!;
          const isMatched = matched.includes(card.pair);
          const shown = isMatched || up.includes(i) || peek === card.pair;
          const name = fillText(text.memoryCard, { n: i + 1 });
          return (
            <button
              key={card.id}
              type="button"
              className={styles.memoryCard}
              data-up={shown || undefined}
              data-matched={isMatched || undefined}
              data-peek={peek === card.pair || undefined}
              data-pair={card.pair}
              aria-label={`${name}, ${shown ? label(face) : text.memoryFaceDown}`}
              aria-disabled={isMatched || undefined}
              onClick={() => flip(i)}
            >
              <span className={styles.memoryInner} aria-hidden="true">
                <span className={styles.memoryBack}>
                  <svg viewBox="-12 -12 24 24">
                    <circle r="10" className={styles.memoryBackRing} />
                    <path d={heartPath(0, 0.6, 12)} className={styles.memoryBackHeart} />
                  </svg>
                </span>
                <span className={styles.memoryFront}>
                  <CardFace day={day} face={face} />
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </>
  );
}

function CardFace({ day, face }: { day: number; face: Face }) {
  const url = useSignedUrl(day, "file" in face ? face.file : undefined);
  if (!("file" in face)) return <Illustration id={face.illustration} className={styles.fill} />;
  // Private signed URL: bypass the shared image optimizer and caches.
  // eslint-disable-next-line @next/next/no-img-element
  return url ? <img src={url} alt="" className={styles.fill} /> : <span className={styles.fill} />;
}
