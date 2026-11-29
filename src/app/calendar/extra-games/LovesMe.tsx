"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { fillText } from "@/lib/calendar-view";
import { lovesMePhrase, petalAngles } from "@/lib/games/extra-logic";
import { heartPath } from "../../scene/heart";
import type { ExtraGameProps } from "./ExtraGameHost";
import styles from "./extra-games.module.css";

const PETAL = "M0 -16 C -24 -26 -29 -66 0 -88 C 29 -66 24 -26 0 -16 Z";
const VEIN = "M0 -22 L0 -76";

/** Loves me / loves me not: pick every petal; the last one always says "loves me". */
export function LovesMe({ config, text, setHint, onComplete }: ExtraGameProps<"loves-me">) {
  const total = config.petals;
  const [picked, setPicked] = useState<number[]>([]);
  const refs = useRef<(SVGPathElement | null)[]>([]);
  const phrase = lovesMePhrase(picked.length, total);
  const finished = picked.length === total;

  useEffect(() => setHint(null), [setHint]);
  useEffect(() => {
    if (!finished) return;
    const id = setTimeout(onComplete, 900);
    return () => clearTimeout(id);
  }, [finished, onComplete]);

  function pick(i: number) {
    if (picked.includes(i)) return;
    const next = [...picked, i];
    setPicked(next);
    // Keep keyboard focus on the flower: move to the next petal still there.
    const after = [...Array(total).keys()].map((k) => (i + 1 + k) % total).find((k) => !next.includes(k));
    if (after !== undefined) refs.current[after]?.focus();
  }

  function onKey(e: KeyboardEvent, i: number) {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    pick(i);
  }

  const words = {
    start: text.lovesMeStart,
    lovesMe: config.lovesMe,
    lovesMeNot: config.lovesMeNot,
    final: config.final,
  }[phrase];

  return (
    <div className={styles.lovesMe} data-phrase={phrase}>
      <p className={styles.lovesMePhrase} aria-live="polite" data-testid="loves-me-phrase">
        {words}
      </p>
      <svg viewBox="-110 -110 220 262" className={styles.flower} role="group" aria-label={fillText(text.lovesMeLeft, { left: total - picked.length })}>
        <path d="M2 40 C 10 80 -4 112 6 146" className={styles.stem} />
        <path d="M6 122 C 24 108 42 112 52 102 C 38 124 22 128 6 122 Z" className={styles.leaf} />
        <circle r="100" className={styles.flowerDisc} />
        {petalAngles(total).map((angle, i) => {
          const gone = picked.includes(i);
          return (
            <g key={i} transform={`rotate(${angle})`}>
              <g className={styles.petalWrap} data-picked={gone || undefined} style={{ ["--drift" as string]: `${(i % 2 ? 1 : -1) * 24}deg` }}>
                <path
                  ref={(el) => {
                    refs.current[i] = el;
                  }}
                  d={PETAL}
                  className={styles.petal}
                  role={gone ? undefined : "button"}
                  tabIndex={gone ? -1 : 0}
                  aria-hidden={gone || undefined}
                  aria-label={fillText(text.lovesMePetal, { n: i + 1, total })}
                  data-petal={i}
                  onClick={() => pick(i)}
                  onKeyDown={(e) => onKey(e, i)}
                />
                <path d={VEIN} className={styles.petalVein} />
              </g>
            </g>
          );
        })}
        <circle r="24" className={styles.flowerCentre} />
        <path d={heartPath(0, 2, 34)} className={styles.flowerHeart} data-final={finished || undefined} />
      </svg>
    </div>
  );
}
