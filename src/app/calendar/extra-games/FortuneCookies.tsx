"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { fillText } from "@/lib/calendar-view";
import { heartPath } from "../../scene/heart";
import type { ExtraGameProps } from "./ExtraGameHost";
import styles from "./fortune-cookies.module.css";

/** Cookie spots in the jar (bottom row first), in the 240 × 270 drawing. */
const SPOTS = [
  [75, 222, -8],
  [120, 226, 6],
  [165, 220, -4],
  [82, 186, 10],
  [127, 190, -6],
  [170, 184, 8],
  [72, 150, -4],
  [118, 154, 12],
  [164, 148, -10],
  [84, 114, 6],
  [128, 118, -8],
  [168, 112, 4],
] as const;

// A folded fortune cookie: a dome pinched at the fold, its corners curling under, a slip peeking out.
const COOKIE = "M-22 6 C -25 -10 -10 -18 0 -16 C 10 -18 25 -10 22 6 C 15 1 7 3 3 9 L 0 13 L -3 9 C -7 3 -15 1 -22 6 Z";
const FOLD = "M0 -16 C -5 -6 -3 4 0 13";
const SHADE = "M0 -16 C -5 -6 -3 4 0 13 L -3 9 C -7 3 -15 1 -22 6 C -25 -10 -10 -18 0 -16 Z";
const SLIP = "M-1 9 L 11 14 L 12 11 L 1 6 Z";
const LEFT_HALF = "M0 -16 C -10 -18 -25 -10 -22 6 C -15 1 -7 3 -3 9 L 0 13 C -3 4 -5 -6 0 -16 Z";
const RIGHT_HALF = "M0 -16 C 10 -18 25 -10 22 6 C 15 1 7 3 3 9 L 0 13 C 3 4 5 -6 0 -16 Z";

/** Fortune cookies: whichever cookie is picked, the fortunes come out in order; the last is golden. */
export function FortuneCookies({ config, text, setHint, onComplete }: ExtraGameProps<"fortune-cookies">) {
  const total = config.fortunes.length;
  const [taken, setTaken] = useState<number[]>([]); // jar spots emptied, in order
  const refs = useRef<(SVGGElement | null)[]>([]);
  const left = total - taken.length;
  const finished = left === 0;

  useEffect(() => setHint(null), [setHint]);
  useEffect(() => {
    if (!finished) return;
    const id = setTimeout(onComplete, 1400);
    return () => clearTimeout(id);
  }, [finished, onComplete]);

  function crack(spot: number) {
    if (taken.includes(spot)) return;
    const next = [...taken, spot];
    setTaken(next);
    const after = [...Array(total).keys()].find((k) => !next.includes(k));
    if (after !== undefined) refs.current[after]?.focus();
  }

  function onKey(e: KeyboardEvent, spot: number) {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    crack(spot);
  }

  const latest = taken.length - 1;
  const fortune = latest >= 0 ? config.fortunes[latest] : undefined;
  const golden = finished;

  return (
    <div className={styles.cookies}>
      <p className={styles.left} aria-live="polite" data-testid="cookies-left">
        {fillText(text.fortuneLeft, { left })}
      </p>

      <svg viewBox="0 0 240 270" className={styles.jar} role="group" aria-label={config.jarLabel}>
        <rect x="64" y="8" width="112" height="22" rx="6" className={styles.lid} />
        <path
          d="M74 30 L74 46 C 34 52 28 74 28 96 L 28 236 C 28 254 40 262 58 262 L 182 262 C 200 262 212 254 212 236 L 212 96 C 212 74 206 52 166 46 L 166 30 Z"
          className={styles.glass}
        />
        {SPOTS.slice(0, total).map(([x, y, r], spot) => {
          const gone = taken.includes(spot);
          const last = left === 1 && !gone;
          return (
            <g key={spot} transform={`translate(${x} ${y}) rotate(${r})`}>
              <g
                ref={(el) => {
                  refs.current[spot] = el;
                }}
                className={styles.cookie}
                role={gone ? undefined : "button"}
                tabIndex={gone ? -1 : 0}
                aria-hidden={gone || undefined}
                aria-label={text.fortuneCookie}
                data-cookie={spot}
                data-gone={gone || undefined}
                data-golden={last || undefined}
                onClick={() => crack(spot)}
                onKeyDown={(e) => onKey(e, spot)}
              >
                <circle r="24" className={styles.hit} />
                <g transform="scale(1.2)">
                  <path d={SLIP} className={styles.slipPeek} />
                  <path d={COOKIE} className={styles.cookieShape} />
                  <path d={SHADE} className={styles.shade} />
                  <path d={FOLD} className={styles.crease} />
                </g>
              </g>
            </g>
          );
        })}
        <path d="M44 100 C 40 140 40 200 46 236" className={styles.shine} />
        <rect x="70" y="58" width="100" height="26" rx="4" className={styles.label} />
        <text x="120" y="76" className={styles.labelText}>
          {config.jarLabel}
        </text>
      </svg>

      <div className={styles.reveal} aria-live="polite">
        {fortune && (
          <div key={latest} className={styles.opened} data-golden={golden || undefined} data-testid="fortune">
            <svg viewBox="-40 -24 80 44" className={styles.halves} aria-hidden="true">
              <path d={LEFT_HALF} className={`${styles.cookieShape} ${styles.halfLeft}`} />
              <path d={RIGHT_HALF} className={`${styles.cookieShape} ${styles.halfRight}`} />
            </svg>
            <div className={styles.slip}>
              <p className={styles.slipText}>{fortune.text}</p>
              {fortune.lucky && <p className={styles.lucky}>{fillText(text.fortuneLucky, { numbers: fortune.lucky })}</p>}
              {golden && (
                <svg viewBox="0 0 40 40" className={styles.seal} aria-hidden="true">
                  <path d={heartPath(20, 21, 30)} />
                </svg>
              )}
            </div>
          </div>
        )}
      </div>

      {taken.length > 1 && (
        <ol className={styles.history}>
          {config.fortunes.slice(0, latest).map((f, i) => (
            <li key={i}>{f.text}</li>
          ))}
        </ol>
      )}
    </div>
  );
}
