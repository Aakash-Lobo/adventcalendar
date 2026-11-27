"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import type { UiText } from "@/lib/calendar-view";
import type { GameConfig } from "@/lib/contracts/games";
import { heartPath, seeded } from "../../scene/heart";
import { GameProgress, type GameProps } from "./GameHost";
import { GOLD, GOLD_LIGHT, GREEN, GREEN_DARK, IVORY, RED, RED_DARK } from "./Illustration";
import styles from "./games.module.css";

type Config = Extract<GameConfig, { type: "hidden" }>;

/** Hit radius in scene units: at least 48 px across on a 360 px phone. */
const HIT = 33;
const HINT_MS = 2600;

type HiddenObject = { id: string; label: keyof UiText; x: number; y: number; art: ReactNode };

const WINDOW = "#ffd27a";

/** The six objects of the winter-village scene, drawn to sit naturally in it. */
const OBJECTS: HiddenObject[] = [
  {
    id: "heart",
    label: "objectHeart",
    x: 58,
    y: 180,
    art: <path d={heartPath(58, 180, 13)} fill={RED} stroke={RED_DARK} strokeWidth="0.8" />,
  },
  {
    id: "bell",
    label: "objectBell",
    x: 128,
    y: 146,
    art: (
      <g>
        <path d="M128 136 V139" stroke="#3a3a3a" strokeWidth="1" />
        <path d="M128 139 C123 139 122 144 122 148 C122 151 120 152 119 154 H137 C136 152 134 151 134 148 C134 144 133 139 128 139Z" fill={GOLD} stroke="#8a6a2a" strokeWidth="0.6" />
        <circle cx="128" cy="155.5" r="1.6" fill="#8a6a2a" />
      </g>
    ),
  },
  {
    id: "candle",
    label: "objectCandle",
    x: 196,
    y: 172,
    art: (
      <g>
        <rect x="193" y="170" width="6" height="12" fill={IVORY} stroke="#c9b27a" strokeWidth="0.5" />
        <path d="M196 161 C193.5 165 194 168 196 169 C198 168 198.5 165 196 161Z" fill="#f08a2a" />
      </g>
    ),
  },
  {
    id: "mitten",
    label: "objectMitten",
    x: 276,
    y: 230,
    art: (
      <g>
        <path d="M270 226 C268 218 272 213 277 214 C279 210 284 212 283 217 C285 222 284 230 282 234 H272 Z" fill={RED} />
        <rect x="271" y="233" width="12" height="4" rx="1" fill={IVORY} />
      </g>
    ),
  },
  {
    id: "candy-cane",
    label: "objectCandyCane",
    x: 206,
    y: 264,
    art: (
      <g strokeLinecap="round" fill="none">
        <path d="M210 278 V258 A5 5 0 0 0 200 258" stroke={IVORY} strokeWidth="3.4" />
        <path d="M210 278 V258 A5 5 0 0 0 200 258" stroke={RED} strokeWidth="3.4" strokeDasharray="2.4 2.4" />
      </g>
    ),
  },
  {
    id: "gift",
    label: "objectGift",
    x: 352,
    y: 254,
    art: (
      <g>
        <rect x="344" y="249" width="16" height="12" fill={GREEN} />
        <rect x="350.5" y="249" width="3" height="12" fill={GOLD} />
        <rect x="343" y="246" width="18" height="4" fill="#2f6a4c" />
        <path d="M352 246 c-4 -5 -8 -2 -5 0 Z M352 246 c4 -5 8 -2 5 0 Z" fill={GOLD_LIGHT} />
      </g>
    ),
  },
];

/** Hidden objects: find six things in the village; a hint glows over the area of one. */
export function HiddenObjects({ text, setHint, onComplete }: GameProps<Config>) {
  const [found, setFound] = useState<string[]>([]);
  const [glow, setGlow] = useState<{ x: number; y: number } | null>(null);
  const glowTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(glowTimer.current), []);

  const remaining = OBJECTS.filter((o) => !found.includes(o.id));
  const finished = remaining.length === 0;

  useEffect(() => {
    if (!finished) return;
    const id = setTimeout(() => onComplete(), 700);
    return () => clearTimeout(id);
  }, [finished, onComplete]);

  useEffect(() => {
    const target = remaining[0];
    if (!target) return setHint(null);
    setHint(() => {
      // Highlight the area, not the exact spot.
      const rand = Math.random;
      setGlow({ x: target.x + (rand() - 0.5) * 30, y: target.y + (rand() - 0.5) * 24 });
      clearTimeout(glowTimer.current);
      glowTimer.current = setTimeout(() => setGlow(null), HINT_MS);
    });
    // `remaining` is derived from `found`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [found, setHint]);

  function find(id: string) {
    if (found.includes(id)) return;
    setFound((f) => [...f, id]);
    setGlow(null);
  }
  const onKey = (id: string) => (e: KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      find(id);
    }
  };

  return (
    <div className={styles.hidden}>
      <GameProgress template={text.hiddenProgress} values={{ found: found.length, total: OBJECTS.length }} />
      <svg viewBox="0 0 400 300" className={styles.hiddenScene} role="group" aria-label={text.hiddenScene} data-testid="hidden-scene">
        <VillageScene />
        {glow && (
          <circle cx={glow.x} cy={glow.y} r="58" className={styles.hiddenGlow} data-testid="hint-glow" />
        )}
        {OBJECTS.map((o) => {
          const isFound = found.includes(o.id);
          return (
            <g
              key={o.id}
              role="button"
              tabIndex={0}
              aria-label={text[o.label]}
              aria-pressed={isFound}
              data-object={o.id}
              data-found={isFound || undefined}
              className={styles.hiddenObject}
              onClick={() => find(o.id)}
              onKeyDown={onKey(o.id)}
            >
              {o.art}
              <circle cx={o.x} cy={o.y} r={HIT} className={styles.hiddenHit} />
              {isFound && <circle cx={o.x} cy={o.y} r="17" className={styles.hiddenRing} />}
            </g>
          );
        })}
      </svg>
      <ul className={styles.hiddenList}>
        {OBJECTS.map((o) => (
          <li key={o.id} data-found={found.includes(o.id) || undefined}>
            <svg viewBox="-6 -6 12 12" aria-hidden="true">
              {found.includes(o.id) ? <path d="M-3.5 0 L-1 2.6 L3.8 -2.6" /> : <circle r="2" />}
            </svg>
            {text[o.label]}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** The original blue-hour village behind the objects. */
function VillageScene() {
  const rand = seeded(16);
  const stars = Array.from({ length: 40 }, () => ({ x: rand() * 400, y: rand() * 120, r: 0.5 + rand() * 1.1 }));
  const flakes = Array.from({ length: 60 }, () => ({ x: rand() * 400, y: rand() * 300, r: 0.6 + rand() * 1.4 }));
  return (
    <g aria-hidden="true">
      <defs>
        <linearGradient id="hidden-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0d1a2b" />
          <stop offset="1" stopColor="#3a5a86" />
        </linearGradient>
      </defs>
      <rect width="400" height="300" fill="url(#hidden-sky)" />
      {stars.map((s, i) => (
        <circle key={i} cx={s.x} cy={s.y} r={s.r} fill={IVORY} opacity="0.7" />
      ))}
      <circle cx="330" cy="46" r="18" fill={IVORY} opacity="0.92" />
      <path d="M0 200 Q60 160 130 190 T260 180 T400 190 V300 H0Z" fill="#253c5c" />

      {/* House A */}
      <rect x="28" y="150" width="82" height="88" fill="#7e2a35" />
      <path d="M20 152 L69 108 L118 152Z" fill={IVORY} />
      <path d="M26 152 L69 114 L112 152" fill="none" stroke="#c9d6e6" strokeWidth="2" />
      <rect x="44" y="166" width="28" height="26" fill={WINDOW} />
      <path d="M58 166 V192 M44 179 H72" stroke="#7e2a35" strokeWidth="1.2" opacity="0.5" />
      <rect x="82" y="166" width="18" height="22" fill={WINDOW} opacity="0.85" />
      <rect x="62" y="206" width="20" height="32" fill="#3a2418" />

      {/* Street lamp between the houses */}
      <path d="M118 240 V128 H132" stroke="#2a2a2a" strokeWidth="3" fill="none" />
      <path d="M112 128 h12 l-2 -10 h-8z" fill="#2a2a2a" />
      <circle cx="118" cy="124" r="5" fill="#ffe2a0" />

      {/* House B */}
      <rect x="146" y="128" width="92" height="110" fill={GREEN_DARK} />
      <rect x="214" y="86" width="12" height="30" fill="#5a3f2a" />
      <path d="M138 130 L192 82 L246 130Z" fill={IVORY} />
      <rect x="160" y="150" width="22" height="30" fill={WINDOW} />
      <rect x="186" y="150" width="22" height="34" fill={WINDOW} />
      <path d="M197 150 V184" stroke={GREEN_DARK} strokeWidth="1.2" opacity="0.5" />
      <rect x="160" y="204" width="20" height="34" fill="#3a2418" />
      <circle cx="176" cy="222" r="1.4" fill={GOLD} />
      <path d="M150 128 q10 8 20 0 q10 8 20 0 q10 8 20 0 q10 8 20 0" fill="none" stroke={RED} strokeWidth="1.5" />

      {/* House C */}
      <rect x="250" y="160" width="62" height="78" fill="#5a3f2a" />
      <path d="M243 162 L281 126 L319 162Z" fill={IVORY} />
      <rect x="262" y="176" width="16" height="18" fill={WINDOW} />
      <rect x="288" y="176" width="16" height="18" fill={WINDOW} opacity="0.8" />

      {/* Fence */}
      <g fill="#c9b08a">
        {[244, 262, 280, 298, 316].map((x) => (
          <rect key={x} x={x} y="232" width="5" height="22" />
        ))}
        <rect x="240" y="238" width="84" height="3" />
        <rect x="240" y="247" width="84" height="3" />
      </g>

      {/* Tree */}
      <rect x="350" y="232" width="8" height="14" fill="#5a3f2a" />
      {[0, 1, 2].map((i) => (
        <path key={i} d={`M354 ${118 + i * 34} L${354 + 22 + i * 12} ${168 + i * 34} H${354 - 22 - i * 12}Z`} fill={i % 2 ? GREEN : "#1f4d38"} />
      ))}
      <path d={heartPath(354, 116, 12)} fill={GOLD} />
      {[
        [346, 158],
        [364, 186],
        [340, 210],
        [372, 222],
      ].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="2.6" fill={i % 2 ? GOLD_LIGHT : RED} />
      ))}

      {/* Snow ground */}
      <path d="M0 238 Q100 228 200 238 T400 236 V300 H0Z" fill={IVORY} />
      <path d="M0 262 Q120 252 240 266 T400 262 V300 H0Z" fill="#e8dcc0" opacity="0.6" />
      {flakes.map((f, i) => (
        <circle key={i} cx={f.x} cy={f.y} r={f.r} fill="#fff" opacity="0.55" />
      ))}
    </g>
  );
}
