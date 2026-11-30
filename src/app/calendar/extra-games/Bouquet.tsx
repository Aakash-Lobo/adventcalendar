"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { fillText } from "@/lib/calendar-view";
import { FLOWER_INFO, type FlowerKind } from "@/lib/contracts/extra-games-more";
import shared from "../games/games.module.css";
import type { ExtraGameProps } from "./ExtraGameHost";
import styles from "./bouquet.module.css";

const COLOURS = {
  red: "#b8323a",
  pink: "#e38fa6",
  white: "#f6f1e7",
  yellow: "#f0c43a",
  purple: "#8d5fb3",
  blue: "#6f9bd6",
  peach: "#f2a77c",
} as const;

const DEFAULT_COLOUR: Record<FlowerKind, keyof typeof COLOURS> = {
  rose: "red",
  tulip: "pink",
  sunflower: "yellow",
  lily: "white",
  daisy: "white",
  peony: "pink",
  carnation: "peach",
  lavender: "purple",
  "forget-me-not": "blue",
};

/** Where each flower sits (centre first), in the 300 × 330 drawing. */
const SPOTS = [
  [150, 100],
  [98, 118],
  [202, 118],
  [124, 54],
  [178, 54],
  [56, 158],
  [244, 158],
  [150, 152],
  [74, 70],
] as const;

/** Leaves around the bouquet: x, y, angle. */
const LEAVES = [
  [118, 196, -150],
  [182, 196, -30],
  [104, 168, -160],
  [196, 168, -20],
  [140, 182, -110],
  [160, 182, -70],
] as const;

const ring = (n: number, draw: (angle: number, i: number) => ReactNode) =>
  Array.from({ length: n }, (_, i) => draw((360 / n) * i, i));

/** Original, simple flower drawings, centred on 0,0, about 24 units across the head. */
function FlowerArt({ kind, colour }: { kind: FlowerKind; colour: string }) {
  const dark = "rgb(0 0 0 / 0.22)";
  switch (kind) {
    case "rose":
      return (
        <g>
          <circle r="22" fill={colour} />
          <path
            d="M0 0 m-4 0 a4 4 0 1 1 8 0 a8 8 0 1 1 -16 0 a12 12 0 1 1 24 0 a16 16 0 1 1 -32 0"
            fill="none"
            stroke={dark}
            strokeWidth="2.2"
          />
        </g>
      );
    case "tulip":
      return (
        <path
          d="M-18 -8 C -21 14 -10 22 0 22 C 10 22 21 14 18 -8 L 10 3 L 4 -18 L 0 -3 L -4 -18 L -10 3 Z"
          fill={colour}
          stroke={dark}
          strokeWidth="1.5"
        />
      );
    case "sunflower":
      return (
        <g>
          {ring(16, (a, i) => (
            <ellipse key={i} rx="5" ry="12" cy="-15" transform={`rotate(${a})`} fill={colour} stroke={dark} strokeWidth="0.8" />
          ))}
          <circle r="10" fill="#6b4a2b" />
          {ring(7, (a, i) => (
            <circle key={i} r="1.4" cy="-5" transform={`rotate(${a})`} fill="#3c2814" />
          ))}
        </g>
      );
    case "lily":
      return (
        <g>
          {ring(6, (a, i) => (
            <path
              key={i}
              d="M0 0 C 7 -8 7 -18 0 -26 C -7 -18 -7 -8 0 0 Z"
              transform={`rotate(${a})`}
              fill={colour}
              stroke={dark}
              strokeWidth="1"
            />
          ))}
          {ring(5, (a, i) => (
            <path
              key={i}
              d="M0 0 L0 -11"
              transform={`rotate(${a + 18})`}
              stroke="#d9822b"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          ))}
        </g>
      );
    case "daisy":
      return (
        <g>
          {ring(14, (a, i) => (
            <ellipse key={i} rx="4" ry="11" cy="-13" transform={`rotate(${a})`} fill={colour} stroke={dark} strokeWidth="0.8" />
          ))}
          <circle r="7" fill="#f0c43a" />
        </g>
      );
    case "peony":
      return (
        <g stroke={dark} strokeWidth="1">
          <circle r="23" fill={colour} />
          {ring(7, (a, i) => (
            <circle key={i} r="9" cy="-13" transform={`rotate(${a})`} fill={colour} />
          ))}
          <circle r="11" fill={colour} />
          <circle r="5" fill={colour} />
        </g>
      );
    case "carnation": {
      const frill = (outer: number, inner: number, n: number) =>
        Array.from({ length: n * 2 }, (_, i) => {
          const r = i % 2 ? inner : outer;
          const t = (Math.PI * i) / n;
          return `${(r * Math.sin(t)).toFixed(1)},${(-r * Math.cos(t)).toFixed(1)}`;
        }).join(" ");
      return (
        <g stroke={dark} strokeWidth="1">
          <polygon points={frill(23, 18, 16)} fill={colour} />
          <polygon points={frill(14, 10, 12)} fill={colour} />
        </g>
      );
    }
    case "lavender":
      return (
        <g>
          <path d="M0 24 L0 -32" stroke="#5b7a45" strokeWidth="2" />
          {Array.from({ length: 9 }, (_, i) => (
            <ellipse
              key={i}
              rx="4.5"
              ry="3.4"
              cx={i % 2 ? 3.5 : -3.5}
              cy={-30 + i * 6}
              fill={colour}
              stroke={dark}
              strokeWidth="0.6"
            />
          ))}
        </g>
      );
    case "forget-me-not":
      return (
        <g>
          {[
            [0, 0],
            [-12, -9],
            [12, -8],
            [-9, 11],
            [10, 11],
          ].map(([x, y], j) => (
            <g key={j} transform={`translate(${x} ${y})`}>
              {ring(5, (a, i) => (
                <circle key={i} r="3.6" cy="-4" transform={`rotate(${a})`} fill={colour} stroke={dark} strokeWidth="0.5" />
              ))}
              <circle r="1.8" fill="#f0c43a" />
            </g>
          ))}
        </g>
      );
  }
}

/** Bouquet: tap each flower to read its tag (meaning + message); the wrapping card opens at the end. */
export function Bouquet({ config, text, setHint, onComplete }: ExtraGameProps<"bouquet">) {
  const flowers = config.flowers;
  const [selected, setSelected] = useState<number | null>(null);
  const [read, setRead] = useState<number[]>([]);
  const refs = useRef<(SVGGElement | null)[]>([]);
  const allRead = read.length === flowers.length;

  useEffect(() => setHint(null), [setHint]);
  useEffect(() => {
    if (!allRead) return;
    const id = setTimeout(onComplete, 700);
    return () => clearTimeout(id);
  }, [allRead, onComplete]);

  function choose(i: number) {
    setSelected(i);
    setRead((r) => (r.includes(i) ? r : [...r, i]));
  }

  function onKey(e: KeyboardEvent, i: number) {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    choose(i);
  }

  function close() {
    const i = selected;
    setSelected(null);
    if (i !== null) refs.current[i]?.focus();
  }

  const current = selected === null ? null : flowers[selected];
  const info = current ? FLOWER_INFO[current.flower] : null;
  const gather = [150, 238] as const;

  return (
    <div className={styles.bouquet}>
      <p className={styles.progress} aria-live="polite" data-testid="bouquet-progress">
        {fillText(text.bouquetRead, {
          read: read.length,
          total: flowers.length,
        })}
      </p>

      <svg viewBox="0 0 300 330" className={styles.art} role="group" aria-label={text.bouquetIntro}>
        {/* The back of the wrapping, behind the flowers. */}
        <path d="M44 128 L150 196 L256 128 L232 214 L68 214 Z" className={styles.paperBack} />
        {flowers.map((_, i) => {
          const [x, y] = SPOTS[i] ?? SPOTS[0];
          return (
            <path
              key={i}
              d={`M${x} ${y + 14} C ${x} ${y + 70}, ${gather[0]} ${gather[1] - 60}, ${gather[0] + (x - 150) * 0.08} ${gather[1] + 40}`}
              className={styles.stem}
            />
          );
        })}
        {/* Greenery tucked in behind the heads. */}
        {LEAVES.map(([x, y, r], i) => (
          <path
            key={i}
            d="M0 0 C 10 -8 26 -8 36 0 C 26 8 10 8 0 0 Z"
            transform={`translate(${x} ${y}) rotate(${r})`}
            className={styles.leaf}
          />
        ))}
        {flowers.map((f, i) => {
          const [x, y] = SPOTS[i] ?? SPOTS[0];
          const name = FLOWER_INFO[f.flower].name;
          return (
            <g key={i} transform={`translate(${x} ${y})`}>
              <g
                ref={(el) => {
                  refs.current[i] = el;
                }}
                className={styles.flower}
                role="button"
                tabIndex={0}
                aria-label={fillText(text.bouquetFlower, { flower: name })}
                aria-pressed={selected === i}
                data-flower={i}
                data-kind={f.flower}
                data-selected={selected === i || undefined}
                data-read={read.includes(i) || undefined}
                onClick={() => choose(i)}
                onKeyDown={(e) => onKey(e, i)}
              >
                <circle r="30" className={styles.hit} />
                <g transform="scale(1.3)">
                  <FlowerArt kind={f.flower} colour={COLOURS[f.colour ?? DEFAULT_COLOUR[f.flower]]} />
                </g>
                <g className={styles.tick} transform="translate(18 -20)" aria-hidden="true">
                  <circle r="7" />
                  <path d="M-3 0 L-1 2.5 L3.5 -2.5" />
                </g>
              </g>
            </g>
          );
        })}
        {/* The front of the wrapping and the bow. */}
        <path d="M60 200 L240 200 L176 318 L124 318 Z" className={styles.paperFront} />
        <path d="M100 200 L138 318 M200 200 L162 318" className={styles.paperFold} />
        <g transform={`translate(150 ${gather[1] + 14})`} className={styles.bow}>
          <path d="M0 0 C -18 -16 -36 -8 -30 4 C -26 12 -10 8 0 0 Z" />
          <path d="M0 0 C 18 -16 36 -8 30 4 C 26 12 10 8 0 0 Z" />
          <path d="M-3 2 L-14 30 L-6 26 L-2 32 Z M3 2 L14 30 L6 26 L2 32 Z" />
          <circle r="5" />
        </g>
      </svg>

      <div className={styles.tagArea} aria-live="polite">
        {current && info && (
          <div key={selected} className={styles.tag} data-testid="bouquet-tag" role="group" aria-label={info.name}>
            <span className={styles.string} aria-hidden="true" />
            <div className={styles.tagPaper}>
              <span className={styles.hole} aria-hidden="true" />
              <p className={styles.tagName}>{info.name}</p>
              <p className={styles.tagMeaning}>
                <span>{text.bouquetMeans}: </span>
                {current.meaning ?? info.meaning}
              </p>
              <p className={styles.tagMessage}>{current.message}</p>
              <button type="button" className={shared.secondary} onClick={close}>
                {text.bouquetClose}
              </button>
            </div>
          </div>
        )}
      </div>

      {allRead && config.note && selected === null && (
        <div className={styles.card} data-testid="bouquet-note">
          <p>{config.note}</p>
        </div>
      )}
    </div>
  );
}
