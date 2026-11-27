import { useId, type ReactNode } from "react";
import type { UiText } from "@/lib/calendar-view";
import type { ILLUSTRATION_IDS } from "@/lib/contracts/games";
import { heartPath, seeded } from "../../scene/heart";

/*
 * The built-in Christmas illustrations used when a creator supplies no
 * personal photo: memory-card faces and the picture-puzzle fallback. All are
 * original SVG on a 100 × 100 canvas with a full-bleed blue-hour background,
 * so each third of the picture stays distinct when cut into puzzle tiles.
 */

export type IllustrationId = (typeof ILLUSTRATION_IDS)[number];

const NAVY = "#142235";
const GOLD = "#d4b16a";
const GOLD_LIGHT = "#f0d99a";
const RED = "#b8283f";
const RED_DARK = "#7e1628";
const IVORY = "#f6ebd1";
const GREEN = "#285740";
const GREEN_DARK = "#153e2e";

export const ILLUSTRATION_LABEL: Record<IllustrationId, keyof UiText> = {
  "heart-ornament": "illustrationHeartOrnament",
  candle: "illustrationCandle",
  gift: "illustrationGift",
  snowflake: "illustrationSnowflake",
  dove: "illustrationDove",
  "heart-tree": "illustrationHeartTree",
  bell: "illustrationBell",
  mistletoe: "illustrationMistletoe",
  "winter-village": "illustrationWinterVillage",
};

/** Background tint per illustration, so matching memory cards read as a pair at a glance. */
const SKY: Record<IllustrationId, [string, string]> = {
  "heart-ornament": ["#2a1830", "#5b2337"],
  candle: ["#1c1a2c", "#4a3320"],
  gift: ["#142235", "#284b6a"],
  snowflake: ["#10243c", "#2c5a7c"],
  dove: ["#1b2b3e", "#5d6e84"],
  "heart-tree": ["#0f1d2e", "#2b4466"],
  bell: ["#251a12", "#5a4220"],
  mistletoe: ["#10261d", "#2d5a43"],
  "winter-village": ["#0d1a2b", "#33507a"],
};

function Snow({ seed, count = 26 }: { seed: number; count?: number }) {
  const rand = seeded(seed);
  return (
    <g fill={IVORY}>
      {Array.from({ length: count }, (_, i) => (
        <circle key={i} cx={rand() * 100} cy={rand() * 100} r={0.4 + rand() * 0.9} opacity={0.25 + rand() * 0.5} />
      ))}
    </g>
  );
}

function Art({ id, uid }: { id: IllustrationId; uid: string }): ReactNode {
  const g = (name: string) => `${uid}-${name}`;
  switch (id) {
    case "heart-ornament":
      return (
        <>
          <defs>
            <linearGradient id={g("h")} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#e2566b" />
              <stop offset="1" stopColor={RED_DARK} />
            </linearGradient>
          </defs>
          <path d="M50 0 V26" stroke={GOLD} strokeWidth="1.2" />
          <path d="M28 10 Q50 20 72 10" stroke={GREEN} strokeWidth="5" fill="none" strokeLinecap="round" />
          <circle cx="50" cy="16" r="3" fill={RED} />
          <rect x="44" y="25" width="12" height="7" rx="1.5" fill={GOLD} />
          <path d={heartPath(50, 58, 58)} fill={`url(#${g("h")})`} stroke={GOLD_LIGHT} strokeWidth="1.6" />
          <path d={heartPath(50, 58, 44)} fill="none" stroke={GOLD} strokeWidth="0.8" strokeDasharray="2 2" />
          <path d="M33 46 Q36 39 43 39" stroke="#fff" strokeOpacity="0.6" strokeWidth="2.4" fill="none" strokeLinecap="round" />
          <path d={heartPath(50, 60, 12)} fill={GOLD_LIGHT} />
        </>
      );
    case "candle":
      return (
        <>
          <defs>
            <radialGradient id={g("glow")}>
              <stop offset="0" stopColor="#ffdd99" stopOpacity="0.8" />
              <stop offset="1" stopColor="#ffdd99" stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle cx="50" cy="30" r="30" fill={`url(#${g("glow")})`} />
          <path d="M50 16 C43 26 45 34 50 36 C55 34 57 26 50 16Z" fill="#ffd27a" />
          <path d="M50 24 C47 29 48 33 50 34 C52 33 53 29 50 24Z" fill="#fff4d2" />
          <path d="M50 36 V40" stroke="#3a2a18" strokeWidth="1.2" />
          <rect x="38" y="40" width="24" height="44" rx="2" fill={IVORY} />
          <path d="M38 46 Q44 50 46 44 Q47 54 52 47" fill="none" stroke="#e6d3a8" strokeWidth="2" />
          <rect x="38" y="40" width="5" height="44" fill="#fff" opacity="0.35" />
          <ellipse cx="50" cy="86" rx="26" ry="6" fill={GOLD} />
          <ellipse cx="50" cy="84.5" rx="22" ry="3.5" fill={GOLD_LIGHT} />
          <path d="M22 84 Q28 74 36 82 Q30 80 22 84Z M78 84 Q72 74 64 82 Q70 80 78 84Z" fill={GREEN} />
          <circle cx="30" cy="84" r="2.6" fill={RED} />
          <circle cx="70" cy="84" r="2.6" fill={RED} />
        </>
      );
    case "gift":
      return (
        <>
          <rect x="20" y="44" width="60" height="44" rx="2" fill={RED} />
          <rect x="20" y="44" width="60" height="6" fill={RED_DARK} opacity="0.5" />
          <rect x="16" y="36" width="68" height="12" rx="2" fill="#d23a52" />
          <rect x="45" y="36" width="10" height="52" fill={GOLD} />
          <rect x="45" y="36" width="3" height="52" fill={GOLD_LIGHT} />
          <path d="M50 36 C38 20 24 26 32 34 C36 38 46 37 50 36Z" fill={GOLD} stroke={GOLD_LIGHT} strokeWidth="1" />
          <path d="M50 36 C62 20 76 26 68 34 C64 38 54 37 50 36Z" fill={GOLD} stroke={GOLD_LIGHT} strokeWidth="1" />
          <circle cx="50" cy="36" r="4" fill={GOLD_LIGHT} />
          <path d={heartPath(33, 68, 10)} fill={GOLD_LIGHT} opacity="0.8" />
          <path d={heartPath(67, 74, 8)} fill={GOLD_LIGHT} opacity="0.6" />
          <path d="M0 92 H100 V100 H0Z" fill={IVORY} opacity="0.85" />
        </>
      );
    case "snowflake":
      return (
        <g stroke={GOLD_LIGHT} strokeWidth="2.4" strokeLinecap="round" fill="none">
          {[0, 60, 120, 180, 240, 300].map((a) => (
            <g key={a} transform={`rotate(${a} 50 50)`}>
              <path d="M50 50 V14" />
              <path d="M50 26 L42 18 M50 26 L58 18" />
              <path d="M50 38 L40 30 M50 38 L60 30" strokeWidth="1.8" />
              <circle cx="50" cy="12" r="2" fill={GOLD} stroke="none" />
            </g>
          ))}
          <path d={heartPath(50, 51, 14)} fill={RED} stroke={GOLD} strokeWidth="1.2" />
        </g>
      );
    case "dove":
      return (
        <>
          <circle cx="74" cy="24" r="10" fill={IVORY} opacity="0.85" />
          <path
            d="M18 60 C30 46 48 44 60 50 C66 40 74 36 82 38 C78 42 76 46 76 50 L88 52 L76 56 C72 70 56 78 38 74 C30 72 22 68 18 60Z"
            fill={IVORY}
          />
          <path d="M36 58 C44 36 58 22 74 16 C66 30 62 44 52 56Z" fill="#fff" />
          <path d="M40 58 C48 42 58 32 70 24" fill="none" stroke={GOLD} strokeWidth="1" />
          <path d="M18 60 L6 54 L10 62 L4 68 L22 66Z" fill={IVORY} />
          <circle cx="78" cy="44" r="1.6" fill={NAVY} />
          <path d="M86 54 C80 64 72 66 64 64" fill="none" stroke={GREEN} strokeWidth="1.6" />
          <path d="M80 60 q-4 -5 -8 -1 q4 4 8 1Z M72 64 q-4 -5 -8 -1 q4 4 8 1Z" fill={GREEN} />
          <path d={heartPath(50, 88, 9)} fill={RED} />
        </>
      );
    case "heart-tree":
      return (
        <>
          <path d="M0 86 Q50 78 100 86 V100 H0Z" fill={IVORY} />
          <rect x="46" y="80" width="8" height="10" fill="#6b4a2a" />
          {[0, 1, 2, 3].map((i) => {
            const top = 18 + i * 15;
            const hw = 12 + i * 8;
            return <path key={i} d={`M50 ${top} L${50 + hw} ${top + 26} H${50 - hw}Z`} fill={i % 2 ? GREEN : GREEN_DARK} />;
          })}
          <path d="M36 44 Q50 50 64 44 M30 60 Q50 67 70 60 M26 76 Q50 84 74 76" fill="none" stroke={GOLD} strokeWidth="1" />
          {[
            [44, 38, RED],
            [58, 52, GOLD_LIGHT],
            [38, 58, GOLD_LIGHT],
            [62, 70, RED],
            [48, 66, RED],
            [32, 76, RED],
            [70, 78, GOLD_LIGHT],
          ].map(([x, y, c], i) => (
            <path key={i} d={heartPath(x as number, y as number, 7)} fill={c as string} />
          ))}
          <path d={heartPath(50, 15, 14)} fill={GOLD} stroke={GOLD_LIGHT} strokeWidth="1" />
          <circle cx="18" cy="20" r="6" fill={IVORY} opacity="0.8" />
        </>
      );
    case "bell":
      return (
        <>
          <path d="M50 4 V20" stroke={GOLD} strokeWidth="1.2" />
          {(
            [
              [36, -14],
              [64, 14],
            ] as const
          ).map(([x, r]) => (
            <g key={x} transform={`rotate(${r} ${x} 26)`}>
              <path
                d={`M${x} 26 C${x - 10} 26 ${x - 14} 36 ${x - 14} 50 C${x - 14} 60 ${x - 18} 64 ${x - 20} 68 H${x + 20} C${x + 18} 64 ${x + 14} 60 ${x + 14} 50 C${x + 14} 36 ${x + 10} 26 ${x} 26Z`}
                fill={GOLD}
                stroke={GOLD_LIGHT}
                strokeWidth="1"
              />
              <path d={`M${x - 8} 36 C${x - 10} 44 ${x - 10} 54 ${x - 12} 62`} stroke="#fff" strokeOpacity="0.5" strokeWidth="2" fill="none" />
              <circle cx={x} cy="71" r="4" fill="#a8823a" />
            </g>
          ))}
          <path d="M50 22 C40 12 30 16 36 22 C40 26 46 24 50 22Z M50 22 C60 12 70 16 64 22 C60 26 54 24 50 22Z" fill={RED} />
          <path d="M48 24 L40 40 M52 24 L60 40" stroke={RED} strokeWidth="3" strokeLinecap="round" />
          <circle cx="50" cy="22" r="3" fill={RED_DARK} />
          <path d="M0 90 Q50 84 100 90 V100 H0Z" fill={IVORY} opacity="0.8" />
        </>
      );
    case "mistletoe":
      return (
        <>
          <path d="M50 0 V30" stroke={GOLD} strokeWidth="1.2" />
          <path d="M50 30 C40 22 32 26 38 32 C42 35 48 33 50 30Z M50 30 C60 22 68 26 62 32 C58 35 52 33 50 30Z" fill={RED} />
          {[
            [-40, 30],
            [-15, 34],
            [15, 34],
            [40, 30],
            [-60, 24],
            [60, 24],
          ].map(([a, len], i) => (
            <g key={i} transform={`rotate(${a} 50 32)`}>
              <path d={`M50 32 V${32 + (len as number)}`} stroke={GREEN_DARK} strokeWidth="1.6" />
              <path
                d={`M50 ${32 + (len as number) * 0.6} q-10 6 -6 18 q8 -6 6 -18Z M50 ${32 + (len as number) * 0.6} q10 6 6 18 q-8 -6 -6 -18Z`}
                fill={i % 2 ? GREEN : "#3c7a58"}
              />
            </g>
          ))}
          {[
            [44, 58],
            [50, 62],
            [56, 58],
            [40, 66],
            [60, 66],
          ].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="3.2" fill={IVORY} stroke={GOLD} strokeWidth="0.6" />
          ))}
          <path d={heartPath(50, 86, 12)} fill={GOLD} />
        </>
      );
    case "winter-village":
      return (
        <>
          <circle cx="78" cy="18" r="8" fill={IVORY} opacity="0.9" />
          <path d="M0 64 L14 52 L22 60 L34 46 L48 60 L62 50 L74 58 L86 48 L100 58 V100 H0Z" fill="#20324c" />
          {[
            [8, 62, 20, 22, RED],
            [32, 56, 22, 28, GREEN_DARK],
            [58, 62, 18, 22, "#5a3f2a"],
            [78, 58, 18, 26, GREEN],
          ].map(([x, y, w, h, c], i) => {
            const X = x as number;
            const Y = y as number;
            const W = w as number;
            const H = h as number;
            return (
              <g key={i}>
                <rect x={X} y={Y} width={W} height={H} fill={c as string} />
                <path d={`M${X - 3} ${Y} L${X + W / 2} ${Y - 12} L${X + W + 3} ${Y}Z`} fill={IVORY} />
                <rect x={X + W * 0.2} y={Y + 6} width={W * 0.22} height="6" fill="#ffd27a" />
                <rect x={X + W * 0.58} y={Y + 6} width={W * 0.22} height="6" fill="#ffd27a" />
                <rect x={X + W * 0.38} y={Y + H - 9} width={W * 0.24} height="9" fill="#3a2a18" />
              </g>
            );
          })}
          <path d="M0 84 Q50 78 100 84 V100 H0Z" fill={IVORY} />
          <path d={heartPath(41, 72, 6)} fill="#ffd27a" />
        </>
      );
  }
}

const ID_SEED: Record<IllustrationId, number> = {
  "heart-ornament": 1,
  candle: 2,
  gift: 3,
  snowflake: 4,
  dove: 5,
  "heart-tree": 6,
  bell: 7,
  mistletoe: 8,
  "winter-village": 9,
};

/**
 * One illustration. `viewBox` crops it (the picture puzzle draws each tile
 * as a crop of the same artwork). Decorative unless a `label` is given.
 */
export function Illustration({
  id,
  className,
  viewBox = "0 0 100 100",
  label,
}: {
  id: IllustrationId;
  className?: string;
  viewBox?: string;
  label?: string;
}) {
  const uid = useId().replace(/:/g, "");
  const [a, b] = SKY[id];
  return (
    <svg
      viewBox={viewBox}
      className={className}
      preserveAspectRatio="xMidYMid slice"
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <defs>
        <linearGradient id={`${uid}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={a} />
          <stop offset="1" stopColor={b} />
        </linearGradient>
      </defs>
      <rect width="100" height="100" fill={`url(#${uid}-sky)`} />
      <Snow seed={ID_SEED[id]} />
      <Art id={id} uid={uid} />
    </svg>
  );
}

export { NAVY, GOLD, GOLD_LIGHT, RED, RED_DARK, IVORY, GREEN, GREEN_DARK };
