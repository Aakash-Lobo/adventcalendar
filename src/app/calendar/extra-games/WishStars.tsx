"use client";

import { useEffect, useState, type KeyboardEvent } from "react";
import { shuffle } from "@/lib/games/logic";
import { skySpots } from "@/lib/games/extra-logic-new";
import { GameProgress } from "../games/GameHost";
import type { ExtraGameProps } from "./ExtraGameHost";
import styles from "./wish-stars.module.css";

const W = 320;
const H = 260;

type Fake = "plane" | "satellite" | "firefly";
/** What a screen reader hears for each light: the same clues the eye gets. */
const LOOKS: Record<Fake | "star", string> = {
  star: "twinkling",
  plane: "blinking red and green",
  satellite: "gliding very steadily",
  firefly: "glowing a little too close",
};

const FAKES: Record<Fake, { name: string; line: string }> = {
  plane: {
    name: "a plane",
    line: "That's a plane. It's going to Frankfurt. It can't grant wishes; it can barely grant legroom.",
  },
  satellite: {
    name: "a satellite",
    line: "That's a satellite. It thinks you're cute, but it is legally not allowed to grant wishes.",
  },
  firefly: {
    name: "a firefly",
    line: "A firefly. In December? Suspicious. Definitely not a star.",
  },
};

type Spot = { x: number; y: number; wish: number | null; fake: Fake | null };

const star = (r: number) =>
  `M0 ${-r} C ${r * 0.18} ${-r * 0.18} ${r * 0.18} ${-r * 0.18} ${r} 0 C ${r * 0.18} ${r * 0.18} ${r * 0.18} ${r * 0.18} 0 ${r} C ${-r * 0.18} ${r * 0.18} ${-r * 0.18} ${r * 0.18} ${-r} 0 C ${-r * 0.18} ${-r * 0.18} ${-r * 0.18} ${-r * 0.18} 0 ${-r} Z`;

/**
 * Make a wish: a sky of stars, each holding a wish (a compliment). Tap one
 * and it streaks away as a shooting star, leaving its wish behind. Some
 * things that twinkle aren't stars; tapping those gets a funny line.
 */
export function WishStars({ config, text, reduced, setHint, mistake, onComplete }: ExtraGameProps<"wish-stars">) {
  const [spots] = useState<Spot[]>(() => {
    const kinds = shuffle(Object.keys(FAKES) as Fake[]);
    const fakes: Fake[] = Array.from({ length: config.fakes }, (_, i) => kinds[i % kinds.length]!);
    const all: Omit<Spot, "x" | "y">[] = shuffle([
      ...config.wishes.map((_, i) => ({ wish: i, fake: null })),
      ...fakes.map((fake) => ({ wish: null, fake })),
    ]);
    return skySpots(all.length, Math.random, W, H).map((p, i) => ({ ...p, ...all[i]! }));
  });
  const [made, setMade] = useState<number[]>([]); // wishes in the order made
  const [gone, setGone] = useState<Set<number>>(() => new Set());
  const [shooting, setShooting] = useState<number | null>(null);
  const total = config.wishes.length;
  const finished = made.length === total;

  useEffect(() => setHint(null), [setHint]);
  useEffect(() => {
    if (!finished) return;
    const id = setTimeout(onComplete, reduced ? 800 : 2400);
    return () => clearTimeout(id);
  }, [finished, reduced, onComplete]);

  function tap(i: number) {
    const spot = spots[i]!;
    if (gone.has(i) || finished) return;
    setGone((g) => new Set(g).add(i));
    if (spot.fake) {
      mistake(FAKES[spot.fake].line);
      return;
    }
    setShooting(i);
    setMade((m) => [...m, spot.wish!]);
  }

  const latest = made.at(-1);

  return (
    <div className={styles.wish}>
      <GameProgress template={text.wishProgress} values={{ made: made.length, total }} />
      <svg viewBox={`0 0 ${W} ${H}`} className={styles.sky} role="group" aria-label={text.wishSky} data-finished={finished || undefined}>
        <defs>
          <linearGradient id="wish-trail" x1="0" x2="1">
            <stop offset="0" stopColor="#fff6d6" stopOpacity="0" />
            <stop offset="1" stopColor="#fff6d6" stopOpacity="0.9" />
          </linearGradient>
        </defs>
        <rect width={W} height={H} rx="14" className={styles.night} />
        {/* Tiny background stars that can't be tapped. */}
        {Array.from({ length: 40 }, (_, i) => (
          <circle key={i} cx={(i * 83) % W} cy={(i * 47 + 13) % (H - 30)} r={i % 3 ? 0.7 : 1.1} className={styles.dust} />
        ))}
        <path d={`M0 ${H - 26} C 60 ${H - 40} 110 ${H - 18} 170 ${H - 30} C 230 ${H - 42} 280 ${H - 22} ${W} ${H - 34} L${W} ${H} L0 ${H} Z`} className={styles.hills} />

        {spots.map((spot, i) => {
          const isGone = gone.has(i);
          return (
            <g
              key={i}
              role="button"
              tabIndex={isGone || finished ? -1 : 0}
              aria-label={`${text.wishStar} ${i + 1}, ${LOOKS[spot.fake ?? "star"]}`}
              aria-disabled={isGone || undefined}
              className={styles.spot}
              transform={`translate(${spot.x} ${spot.y})`}
              data-kind={spot.fake ?? "star"}
              data-gone={isGone || undefined}
              data-shooting={shooting === i || undefined}
              data-testid="wish-spot"
              onClick={() => tap(i)}
              onKeyDown={(e: KeyboardEvent) => {
                if (e.key !== "Enter" && e.key !== " ") return;
                e.preventDefault();
                tap(i);
              }}
              style={{ ["--d" as string]: `${(i * 0.37) % 2}s` }}
            >
              <circle r="26" className={styles.hit} />
              {spot.fake === "plane" ? (
                <g className={styles.plane}>
                  <path d="M-7 0 L7 0 M-2 -3 L1 0 L-2 3" className={styles.planeBody} />
                  <circle cx="-7" r="1.8" className={styles.red} />
                  <circle cx="7" r="1.8" className={styles.green} />
                  <circle r="1.6" className={styles.white} />
                </g>
              ) : spot.fake === "satellite" ? (
                <g className={styles.satellite}>
                  <rect x="-2.5" y="-2.5" width="5" height="5" className={styles.white} />
                  <rect x="-10" y="-1.5" width="6" height="3" className={styles.panel} />
                  <rect x="4" y="-1.5" width="6" height="3" className={styles.panel} />
                </g>
              ) : spot.fake === "firefly" ? (
                <g className={styles.firefly}>
                  <circle r="5" className={styles.fireGlow} />
                  <circle r="2" className={styles.fireBody} />
                </g>
              ) : (
                <g className={styles.star}>
                  <circle r="9" className={styles.halo} />
                  <path d={star(9)} className={styles.starShape} />
                  <path d="M-46 -20 L0 0" stroke="url(#wish-trail)" className={styles.trail} />
                </g>
              )}
            </g>
          );
        })}
      </svg>

      <div className={styles.wishArea} aria-live="polite">
        {finished && config.ending ? (
          <p className={styles.wishText} data-testid="wish-ending">
            {config.ending}
          </p>
        ) : (
          latest !== undefined && (
            <p key={latest} className={styles.wishText} data-testid="wish-text">
              {config.wishes[latest]}
            </p>
          )
        )}
      </div>

      {made.length > 0 && (
        <section className={styles.made} aria-label={text.wishMade}>
          <p className={styles.madeTitle}>{text.wishMade}</p>
          <ol className={styles.madeList}>
            {made.map((w) => (
              <li key={w}>{config.wishes[w]}</li>
            ))}
          </ol>
        </section>
      )}
    </div>
  );
}
