import type { ReactNode } from "react";
import type { ChristmasFindItem } from "@/lib/contracts/extra-games-new";
import { heartPath } from "../../scene/heart";
import type { Thing } from "./bedroom";

/**
 * The find-it Christmas room: an original, cluttered living room on
 * Christmas Eve, seen from above in a bold cartoon style (dark outlines,
 * warm saturated colours), drawn on a 400 × 600 portrait box so it suits
 * phones. A tree with heart ornaments and a heart topper, a fireplace with
 * stockings, a heart rug, a coffee table, a quilt with a sleeping cat, a
 * record player and a wrapping station, and clutter everywhere.
 *
 * It is meant to be hard: the things on the list are small, some are partly
 * under other things, many sit on something the same colour, and every one
 * has two or three look-alikes nearby that answer a tap with a funny line.
 */

export const XMAS_W = 400;
export const XMAS_H = 600;

const INK = "#2b1d16";
const o = { stroke: INK, strokeWidth: 0.9, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
const thin = { stroke: INK, strokeWidth: 0.6, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
const RED = "#c8323f";
const DEEP = "#8e1f2c";
const GREEN = "#2f7a4a";
const GOLD = "#e0b13c";
const CREAM = "#f7ecd4";
const PINK = "#f2a7b4";

/** Positions art drawn round 0,0. */
const put = (x: number, y: number, rot = 0, s = 1) => `translate(${x} ${y}) rotate(${rot}) scale(${s})`;
const heart = (x: number, y: number, s: number, fill: string, extra: object = {}) => <path d={heartPath(x, y, s)} fill={fill} {...extra} />;

// ───────── Little drawings, each centred on 0,0 ─────────

const gift = (w: number, h: number, fill: string, ribbon: string) => (
  <g>
    <rect x={-w / 2} y={-h / 2} width={w} height={h} rx="1.2" fill={fill} {...o} />
    <path d={`M0 ${-h / 2} V${h / 2} M${-w / 2} 0 H${w / 2}`} stroke={ribbon} strokeWidth="2.2" />
    <path d={`M0 ${-h / 2} C -5 ${-h / 2 - 5} -7 ${-h / 2 + 1} 0 ${-h / 2} C 7 ${-h / 2 + 1} 5 ${-h / 2 - 5} 0 ${-h / 2} Z`} fill={ribbon} {...thin} />
  </g>
);
const heartOrn = (fill: string) => (
  <g>
    <path d="M0 -6 V-4" {...thin} />
    {heart(0, 0.5, 9, fill, o)}
    <circle cx="-1.6" cy="-1" r="0.9" fill="#fff" opacity="0.7" />
  </g>
);
const ball = (fill: string, r = 4) => (
  <g>
    <rect x="-1.2" y={-r - 1.6} width="2.4" height="1.8" fill={GOLD} {...thin} />
    <circle r={r} fill={fill} {...o} />
    <circle cx={-r / 3} cy={-r / 3} r={r / 4} fill="#fff" opacity="0.6" />
  </g>
);
const envelope = (seal: "heart" | "dot" | "stamp") => (
  <g>
    <rect x="-7" y="-4.5" width="14" height="9" rx="0.8" fill={CREAM} {...o} />
    <path d="M-7 -4.5 L0 1 L7 -4.5" fill="none" {...thin} />
    {seal === "heart" && heart(0, 1.2, 4, RED, thin)}
    {seal === "dot" && <circle cy="1" r="1.8" fill={RED} {...thin} />}
    {seal === "stamp" && <rect x="3" y="-3.6" width="3" height="3.4" fill="#5a86b8" {...thin} />}
  </g>
);
const mug = (body: string, decal: "heart" | "star" | "stripes" | "none") => (
  <g>
    <path d="M4 -2 C 8 -2 8 3 4 3" fill="none" {...o} strokeWidth="1.4" />
    <rect x="-4.5" y="-5" width="9" height="10" rx="1.4" fill={body} {...o} />
    <ellipse cy="-5" rx="4.5" ry="1.4" fill="#6b3a1f" {...thin} />
    {decal === "heart" && heart(0, 0.8, 4.4, RED)}
    {decal === "star" && <path d="M0 -2.4 L0.8 -0.4 L2.8 -0.4 L1.2 0.8 L1.8 2.8 L0 1.6 L-1.8 2.8 L-1.2 0.8 L-2.8 -0.4 L-0.8 -0.4 Z" fill={GOLD} />}
    {decal === "stripes" && <path d="M-4.5 -1 H4.5 M-4.5 2 H4.5" stroke={RED} strokeWidth="1.2" />}
  </g>
);
const cane = (
  <g>
    <path d="M1.5 7 V-3 C 1.5 -7 -4.5 -7 -4.5 -3" fill="none" stroke={INK} strokeWidth="3.2" strokeLinecap="round" />
    <path d="M1.5 7 V-3 C 1.5 -7 -4.5 -7 -4.5 -3" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
    <path d="M1.5 7 V-3 C 1.5 -7 -4.5 -7 -4.5 -3" fill="none" stroke={RED} strokeWidth="2" strokeDasharray="1.3 1.3" />
  </g>
);
const caneHeart = (
  <g>
    <g transform="translate(1.6 0)">{cane}</g>
    <g transform="translate(-1.6 0) scale(-1 1)">{cane}</g>
    <path d="M0 8 L0 6" stroke={GREEN} strokeWidth="1.6" />
  </g>
);
const mitten = (fill: string, withHeart: boolean) => (
  <g>
    <path d="M-4 6 V-2 C -4 -7 4 -7 4 -2 V6 Z" fill={fill} {...o} />
    <path d="M-4 -1 C -8 -2 -8 3 -4 3" fill={fill} {...o} />
    <rect x="-4.6" y="5" width="9.2" height="3" rx="1" fill={CREAM} {...thin} />
    {withHeart && heart(0.5, 0.5, 4, "#fff")}
  </g>
);
const polaroid = (inner: "us" | "tree" | "snow") => (
  <g>
    <rect x="-6" y="-7" width="12" height="14" fill="#fffdf6" {...o} />
    <rect x="-4.8" y="-5.8" width="9.6" height="9" fill={inner === "snow" ? "#9fc4e0" : inner === "tree" ? "#1d2a44" : PINK} {...thin} />
    {inner === "us" && (
      <>
        <circle cx="-1.8" cy="-2.6" r="1.4" fill={INK} />
        <circle cx="1.8" cy="-2.6" r="1.4" fill={INK} />
        {heart(0, 1.8, 3, RED)}
      </>
    )}
    {inner === "tree" && <path d="M0 -5 L3 2 H-3 Z" fill={GREEN} />}
    {inner === "snow" && <path d="M-4.8 2 C -2 0 2 0 4.8 1.5 V3.2 H-4.8 Z" fill="#fff" />}
  </g>
);
const cookie = (shape: "heart" | "star" | "round", xo = false) => (
  <g>
    {shape === "heart" && heart(0, 0.5, 8, "#c98a4b", o)}
    {shape === "round" && <circle r="3.6" fill="#c98a4b" {...o} />}
    {shape === "star" && <path d="M0 -4.6 L1.4 -1.4 L4.6 -1.2 L2.2 1 L3 4.4 L0 2.6 L-3 4.4 L-2.2 1 L-4.6 -1.2 L-1.4 -1.4 Z" fill="#c98a4b" {...o} />}
    {xo ? (
      <path d="M-2.4 -0.8 L-0.8 0.8 M-0.8 -0.8 L-2.4 0.8 M1.6 0 m-0.9 0 a0.9 0.9 0 1 0 1.8 0 a0.9 0.9 0 1 0 -1.8 0" fill="none" stroke="#fff" strokeWidth="0.6" />
    ) : (
      <path d="M-1.8 -0.4 H1.8" stroke="#fff" strokeWidth="0.6" strokeDasharray="0.6 0.6" />
    )}
  </g>
);
const ginger = (
  <g>
    <circle cy="-4" r="2.4" fill="#b8733a" {...thin} />
    <path d="M-1.8 -2 L-4.4 0 L-3.6 1.2 L-1.8 0.2 L-2.8 5 L-1.2 5.4 L0 2.4 L1.2 5.4 L2.8 5 L1.8 0.2 L3.6 1.2 L4.4 0 L1.8 -2 Z" fill="#b8733a" {...thin} />
    <circle cy="-0.4" r="0.45" fill="#fff" />
    <circle cy="1.4" r="0.45" fill="#fff" />
  </g>
);
const gingerCouple = (
  <g>
    <g transform="translate(-3 0)">{ginger}</g>
    <g transform="translate(3 0)">{ginger}</g>
    {heart(0, -6.5, 2.6, RED)}
  </g>
);
const globe = (inner: "heart" | "tree") => (
  <g>
    <rect x="-5" y="3" width="10" height="3.6" rx="0.8" fill="#7a4a2a" {...o} />
    <circle cy="-1" r="5.4" fill="#d6ecf6" opacity="0.9" {...o} />
    {inner === "heart" ? heart(0, -0.4, 4.6, RED) : <path d="M0 -4.4 L2.6 1.8 H-2.6 Z" fill={GREEN} />}
    <circle cx="-2.6" cy="-3" r="0.4" fill="#fff" />
    <circle cx="2.4" cy="-1.6" r="0.4" fill="#fff" />
  </g>
);
const teddy = (
  <g>
    <circle cx="-4.4" cy="-6" r="2.2" fill="#a8703f" {...o} />
    <circle cx="4.4" cy="-6" r="2.2" fill="#a8703f" {...o} />
    <ellipse cy="3" rx="6" ry="5.6" fill="#a8703f" {...o} />
    <circle cy="-3.6" r="4.8" fill="#a8703f" {...o} />
    <ellipse cy="-2.2" rx="2" ry="1.4" fill="#e4c39a" />
    <circle cx="-1.8" cy="-4.6" r="0.6" fill={INK} />
    <circle cx="1.8" cy="-4.6" r="0.6" fill={INK} />
    <path d="M-5 0.8 H5" stroke={RED} strokeWidth="2" />
  </g>
);
const reindeer = (
  <g>
    <path d="M-3 -6 L-6 -10 M-4.6 -8 L-7.4 -8 M3 -6 L6 -10 M4.6 -8 L7.4 -8" fill="none" {...o} />
    <ellipse cy="3" rx="5.6" ry="5" fill="#8a5a34" {...o} />
    <circle cy="-3.4" r="4.4" fill="#8a5a34" {...o} />
    <circle cy="-1.4" r="1.3" fill={RED} {...thin} />
  </g>
);
const rose = (
  <g>
    <path d="M0 2 L0 11" stroke={GREEN} strokeWidth="1.2" />
    <path d="M0 7 C 3 5 5 6 5 7 C 3 8 1 8 0 7 Z" fill={GREEN} {...thin} />
    <path d="M-3.4 -0.5 C -3.8 -5 3.8 -5 3.4 -0.5 C 3 3 -3 3 -3.4 -0.5 Z" fill={RED} {...o} />
    <path d="M-1.6 -1.6 C -0.6 -3.2 1.6 -2.6 1.2 -0.8" fill="none" stroke={DEEP} strokeWidth="0.7" />
  </g>
);
const poinsettia = (
  <g>
    {[0, 72, 144, 216, 288].map((a) => (
      <path key={a} transform={`rotate(${a})`} d="M0 0 C -2.4 -3 -1.6 -7 0 -8 C 1.6 -7 2.4 -3 0 0 Z" fill={RED} {...thin} />
    ))}
    <circle r="1.4" fill={GOLD} {...thin} />
  </g>
);
const card = (front: "lips" | "tree") => (
  <g>
    <rect x="-5" y="-6.5" width="10" height="13" rx="0.6" fill={front === "lips" ? "#fff6f0" : "#24553a"} {...o} />
    {front === "lips" ? (
      <path d="M-3 0 C -2 -2 -0.6 -1.6 0 -0.8 C 0.6 -1.6 2 -2 3 0 C 2 2.2 -2 2.2 -3 0 Z M-3 0 H3" fill={RED} stroke={DEEP} strokeWidth="0.4" />
    ) : (
      <path d="M0 -4 L3 2.6 H-3 Z M0 -4.8 L0.5 -4 L-0.5 -4 Z" fill={GOLD} />
    )}
  </g>
);
const padlock = (withHeart: boolean) => (
  <g>
    <path d="M-2.6 -1 V-3.6 C -2.6 -7 2.6 -7 2.6 -3.6 V-1" fill="none" stroke="#8d969e" strokeWidth="1.6" />
    {withHeart ? heart(0, 2.2, 9, GOLD, o) : <rect x="-4" y="-1.4" width="8" height="7" rx="1.2" fill={GOLD} {...o} />}
    <circle cy="1.8" r="0.8" fill={INK} />
  </g>
);
const heartBox = (
  <g>
    {heart(0, 0, 14, DEEP, o)}
    {heart(0, -0.4, 10, RED, thin)}
    <path d="M-3 -4 C -1 -2 1 -2 3 -4" fill="none" stroke={GOLD} strokeWidth="1" />
  </g>
);
const tin = (fill: string) => (
  <g>
    <circle r="6.4" fill={fill} {...o} />
    <circle r="4.6" fill="none" stroke={GOLD} strokeWidth="0.8" />
    <path d="M-1 -2 L1 -2 L0 2 Z" fill="#fff" />
  </g>
);
const perfume = (
  <g>
    <rect x="-1.4" y="-7" width="2.8" height="2.6" fill={GOLD} {...thin} />
    <path d="M-4 -4.4 H4 L5 4.6 C 5 6 -5 6 -5 4.6 Z" fill="#f4b6c6" opacity="0.95" {...o} />
    {heart(0, 0.6, 3.2, "#fff")}
  </g>
);
const jar = (fill: string) => (
  <g>
    <path d="M0 -6 C -1 -7.6 0 -9 0 -9.6 C 0.8 -8.4 1.2 -7.4 0 -6 Z" fill="#f0a030" />
    <rect x="-4" y="-5" width="8" height="10" rx="1.6" fill={fill} {...o} />
    <rect x="-4" y="-1" width="8" height="3" fill={CREAM} {...thin} />
  </g>
);
const candle = (h: number) => (
  <g>
    <path d={`M0 ${-h / 2 - 1} C -1.2 ${-h / 2 - 3} 0 ${-h / 2 - 5} 0 ${-h / 2 - 5.6} C 0.8 ${-h / 2 - 4} 1.2 ${-h / 2 - 3} 0 ${-h / 2 - 1} Z`} fill="#f0a030" />
    <rect x="-2.2" y={-h / 2} width="4.4" height={h} rx="0.6" fill="#fff6e6" {...o} />
  </g>
);
const stocking = (fill: string, mark: "heart" | "star" | "stripes" | "flake") => (
  <g>
    <path d="M-4 -10 H4 V3 C 4 7 1 9 -3 9 C -7 9 -9 6 -7 4 L-4 1 Z" fill={fill} {...o} />
    <rect x="-5" y="-12" width="10" height="4" rx="1" fill={CREAM} {...o} />
    {mark === "heart" && heart(0, -2, 5, "#fff")}
    {mark === "star" && <path d="M0 -5 L1 -2.6 L3.4 -2.4 L1.6 -0.8 L2.2 1.6 L0 0.4 L-2.2 1.6 L-1.6 -0.8 L-3.4 -2.4 L-1 -2.6 Z" fill={GOLD} />}
    {mark === "stripes" && <path d="M-4 -4 H4 M-4 0 H4 M-6 4 H3" stroke={RED} strokeWidth="1.3" />}
    {mark === "flake" && <path d="M0 -5 V1 M-2.6 -3.5 L2.6 -0.5 M2.6 -3.5 L-2.6 -0.5" stroke="#fff" strokeWidth="0.8" />}
  </g>
);
const sock = (fill: string, pattern: "heart" | "stripes") => (
  <g>
    <path d="M-2.4 -6 H2.4 V2 C 2.4 4 4 4.6 5 4.6 V7 H-1 C -2.4 7 -2.4 5.6 -2.4 4.4 Z" fill={fill} {...o} />
    {pattern === "heart" ? heart(0, -1, 3.4, RED) : <path d="M-2.4 -3 H2.4 M-2.4 0 H2.4" stroke="#3a6aa8" strokeWidth="1.1" />}
  </g>
);
const record = (label: "heart" | "plain", labelFill = RED) => (
  <g>
    <circle r="9" fill="#1d1a18" {...o} />
    <circle r="6.6" fill="none" stroke="#45403c" strokeWidth="0.5" />
    <circle r="4.6" fill="none" stroke="#45403c" strokeWidth="0.5" />
    {label === "heart" ? heart(0, 0.2, 6, labelFill, thin) : <circle r="2.8" fill={labelFill} {...thin} />}
    <circle r="0.5" fill="#000" />
  </g>
);
const cat = (
  <g>
    <ellipse cx="1" cy="1" rx="9" ry="6.4" fill="#f0a24a" {...o} />
    <path d="M-6 3 C -2 1 2 1 6 4" fill="none" stroke="#c97a2a" strokeWidth="1" />
    <circle cx="-6" cy="-2" r="4.4" fill="#f0a24a" {...o} />
    <path d="M-9.4 -4.4 L-9 -8 L-6.6 -5.8 M-5 -5.8 L-3 -8 L-2.8 -4.4" fill="#f0a24a" {...thin} />
    <path d="M-7.6 -2 Q -7 -1.4 -6.4 -2 M-5.4 -2 Q -4.8 -1.4 -4.2 -2" fill="none" stroke={INK} strokeWidth="0.5" />
    <path d="M-10 -6 L-5 -11 L-1.6 -6 Z" fill={RED} {...thin} />
    <circle cx="-5" cy="-11" r="1.1" fill="#fff" {...thin} />
    <path d="M9 3 C 12 6 10 9 6 8" fill="none" stroke="#f0a24a" strokeWidth="2" />
  </g>
);
const slipper = (
  <g>
    <ellipse rx="4.6" ry="8" fill="#f3d9a8" {...o} />
    <ellipse cy="-3" rx="3.6" ry="3.4" fill="#e0bf86" {...thin} />
  </g>
);
const wreath = (heartShaped: boolean, s = 1) => (
  <g transform={`scale(${s})`}>
    {heartShaped ? (
      <>
        {heart(0, 0.5, 14, GREEN, o)}
        {heart(0, 0.3, 7, "#3c5a46", thin)}
      </>
    ) : (
      <>
        <circle r="7" fill={GREEN} {...o} />
        <circle r="3.6" fill="#3c5a46" {...thin} />
      </>
    )}
    <circle cx="-3" cy="-4" r="0.9" fill={RED} />
    <circle cx="4" cy="2" r="0.9" fill={RED} />
    <path d="M0 5 C -2 7 -3 7 -3 7 M0 5 C 2 7 3 7 3 7" fill="none" stroke={RED} strokeWidth="1.2" />
  </g>
);
const bird = (dx = 0, flip = false) => (
  <g transform={`translate(${dx} 0) scale(${flip ? -1 : 1} 1)`}>
    <path d="M-4 1 C -4 -3 1 -4 3 -1 L5 -1.6 L4 0 C 4 3 -1 4 -4 1 Z" fill="#fff" {...thin} />
    <circle cx="2" cy="-1" r="0.45" fill={INK} />
  </g>
);
const lovebirds = (
  <g>
    {bird(-3.6)}
    {bird(3.6, true)}
    {heart(0, -4.4, 2.6, RED)}
  </g>
);
const bell = (withHeart: boolean) => (
  <g>
    <path d="M-4.4 3 C -4.4 -1 -3.4 -4.6 0 -4.6 C 3.4 -4.6 4.4 -1 4.4 3 Z" fill={GOLD} {...o} />
    <circle cy="4" r="1.1" fill={GOLD} {...thin} />
    <path d="M-1.4 -6.4 C -1 -4 1 -4 1.4 -6.4" fill="none" stroke={RED} strokeWidth="1" />
    {withHeart && heart(0, -0.2, 2.8, RED)}
  </g>
);
const key = (
  <g>
    <circle cx="-3" r="2" fill="none" stroke={GOLD} strokeWidth="1.4" />
    <path d="M-1 0 H4.6 M3 0 V1.8 M4.6 0 V1.8" stroke={GOLD} strokeWidth="1.2" />
  </g>
);
const hook = (
  <path d="M0 -4 V2 C 0 4.4 -3 4.4 -3 2" fill="none" stroke={GOLD} strokeWidth="1" />
);
const scissors = (
  <g>
    <path d="M-1 -1 L6 -4 M-1 1 L6 4" stroke="#8d969e" strokeWidth="1.2" />
    <circle cx="-3.4" cy="-2" r="1.8" fill="none" stroke={RED} strokeWidth="1.2" />
    <circle cx="-3.4" cy="2" r="1.8" fill="none" stroke={RED} strokeWidth="1.2" />
  </g>
);
const pearl = <circle r="1.3" fill="#fdfaf4" stroke="#bdb2a0" strokeWidth="0.5" />;
const earring = (
  <g>
    <path d="M0 -3.2 C -1.4 -3.2 -1.4 -1.4 0 -1.4" fill="none" stroke={GOLD} strokeWidth="0.6" />
    <circle cy="0.2" r="1.4" fill="#fdfaf4" stroke="#bdb2a0" strokeWidth="0.5" />
  </g>
);
const popcorn = <path d="M-1.4 0 C -1.6 -1.4 0 -1.8 0.6 -1.2 C 1.8 -1.2 1.6 0.6 0.8 1 C 0.4 1.8 -1.2 1.4 -1.4 0 Z" fill="#fff8e4" {...thin} />;
const ticket = (two: boolean) => (
  <g>
    {two && <rect x="-5" y="-4.6" width="11" height="6" rx="0.6" fill="#f2d16b" transform="rotate(-14)" {...thin} />}
    <rect x="-5.4" y="-3" width="11" height="6" rx="0.6" fill="#f2d16b" {...thin} />
    <path d="M2.6 -3 V3" stroke={INK} strokeWidth="0.4" strokeDasharray="0.8 0.6" />
    {two && heart(-1.6, 0.2, 2.6, RED)}
    {!two && <path d="M-3.8 -0.6 H0.8 M-3.8 1 H0" stroke={INK} strokeWidth="0.4" />}
  </g>
);
const tag = (
  <g>
    <path d="M-5 -3 H3 L5.4 0 L3 3 H-5 Z" fill={CREAM} {...thin} />
    <circle cx="3" r="0.7" fill="none" stroke={INK} strokeWidth="0.4" />
    <path d="M-3.6 -0.6 H0.6 M-3.6 1 H-0.4" stroke={RED} strokeWidth="0.5" />
  </g>
);
const mistletoe = (
  <g>
    <path d="M0 -12 V-3" stroke={RED} strokeWidth="0.8" />
    <path d="M0 -3 C -6 -6 -8 0 -2 0.8 Z M0 -3 C 6 -6 8 0 2 0.8 Z" fill="#6aa564" {...thin} />
    <circle cx="-1.2" cy="1.2" r="1.3" fill="#fff" {...thin} />
    <circle cx="1.4" cy="1.8" r="1.3" fill="#fff" {...thin} />
  </g>
);
const holly = (
  <g>
    <path d="M0 0 C -3 -3 -7 -2 -8 0 C -6 0 -6 2 -4 2 C -3 1 -1 1 0 0 Z M0 0 C 3 -3 7 -2 8 0 C 6 0 6 2 4 2 C 3 1 1 1 0 0 Z" fill={GREEN} {...thin} />
    <circle cx="-1" cy="-1" r="1.2" fill={RED} {...thin} />
    <circle cx="1" cy="-1.4" r="1.2" fill={RED} {...thin} />
  </g>
);
const locket = (
  <g>
    <path d="M0 -4 C -6 -9 -9 -1 -6 3 C -2 7 4 7 7 3 C 9 0 6 -8 0 -4" fill="none" stroke={GOLD} strokeWidth="0.5" strokeDasharray="0.6 0.4" />
    {heart(0, 0.6, 5.4, GOLD, thin)}
    <path d="M0 -1.6 V2.6" stroke="#a37a1f" strokeWidth="0.4" />
  </g>
);
const coin = (
  <g>
    <circle r="2.8" fill={GOLD} {...thin} />
    <circle r="1.8" fill="none" stroke="#a37a1f" strokeWidth="0.4" />
  </g>
);
const pinecone = (
  <g>
    <ellipse rx="3" ry="4.6" fill="#8a5a34" {...o} />
    <path d="M-3 -1 L0 1 L3 -1 M-2.6 2 L0 4 L2.6 2 M-2.6 -3.6 L0 -2 L2.6 -3.6" fill="none" stroke="#5e3a1e" strokeWidth="0.6" />
  </g>
);
const book = (fill: string) => (
  <g>
    <rect x="-8" y="-5.5" width="16" height="11" rx="0.8" fill={fill} {...o} />
    <rect x="-8" y="-5.5" width="2.6" height="11" fill="#00000030" />
    <path d="M-3 -2 H5 M-3 0.4 H3" stroke={GOLD} strokeWidth="0.6" />
  </g>
);
const spool = (fill: string) => (
  <g>
    <circle r="5" fill={fill} {...o} />
    <circle r="2" fill="#e8d6b4" {...thin} />
    <path d="M4.6 2 C 8 4 9 8 12 7" fill="none" stroke={fill} strokeWidth="1.4" />
  </g>
);
const roll = (fill: string, dot: string) => (
  <g>
    <rect x="-22" y="-4" width="44" height="8" rx="3" fill={fill} {...o} />
    {[-16, -8, 0, 8, 16].map((x) => (
      <circle key={x} cx={x} cy={(x / 8) % 2 ? 1.5 : -1.5} r="1.1" fill={dot} />
    ))}
    <ellipse cx="22" rx="2" ry="4" fill="#d9c09a" {...thin} />
  </g>
);
const tape = (
  <g>
    <circle r="5" fill="#d7e8f0" opacity="0.9" {...o} />
    <circle r="2.6" fill="#f2e6cf" {...thin} />
  </g>
);
const plate = (
  <g>
    <circle r="21" fill="#fbf6ee" {...o} />
    <circle r="17" fill="none" stroke="#b9cbe0" strokeWidth="1" />
  </g>
);
const pillow = (fill: string, w = 30, h = 22) => (
  <g>
    <rect x={-w / 2} y={-h / 2} width={w} height={h} rx="6" fill={fill} {...o} />
    <path d={`M${-w / 2 + 4} 0 H${w / 2 - 4}`} stroke="#00000025" strokeWidth="1" />
  </g>
);

const playingCard = (
  <g>
    <rect x="-4.4" y="-6" width="8.8" height="12" rx="1" fill="#fffdf6" {...o} />
    {heart(0, 0.4, 4, RED)}
    <path d="M-3 -4.4 V-2.8 M3 4.4 V2.8" stroke={RED} strokeWidth="0.7" />
  </g>
);
const die = (
  <g>
    <rect x="-2.6" y="-2.6" width="5.2" height="5.2" rx="1" fill="#fff" {...thin} />
    <circle cx="-1.1" cy="-1.1" r="0.5" fill={INK} />
    <circle cx="1.1" cy="1.1" r="0.5" fill={INK} />
  </g>
);
const yarn = (fill: string) => (
  <g>
    <circle r="4.6" fill={fill} {...o} />
    <path d="M-3.6 -2 C -1 0 1 0 3.6 -2.4 M-4 1 C -1 3 2 3 4 0.6 M-1.4 -4.2 C 0 -1 0 2 -1 4.4" fill="none" stroke="#00000035" strokeWidth="0.6" />
  </g>
);
const lantern = (
  <g>
    <path d="M-3 -9 C -3 -12 3 -12 3 -9" fill="none" {...o} />
    <rect x="-5" y="-9" width="10" height="3" rx="1" fill="#3a3a3a" {...o} />
    <rect x="-4" y="-6" width="8" height="11" fill="#ffe3a0" opacity="0.9" {...o} />
    <path d="M0 -3 C -1.4 -1 0 1 0 2 C 1.2 1 1.4 -1 0 -3 Z" fill="#f0a030" />
    <rect x="-5.4" y="5" width="10.8" height="3" rx="1" fill="#3a3a3a" {...o} />
  </g>
);
const teapot = (
  <g>
    <path d="M6 -1 C 10 -3 11 -6 12 -6 C 11 -2 9 2 6 3" fill="#fff" {...o} />
    <path d="M-6 -2 C -10 -2 -10 4 -6 4" fill="none" {...o} strokeWidth="1.4" />
    <ellipse cy="1" rx="7" ry="6" fill="#fff" {...o} />
    <ellipse cy="-4.6" rx="3.4" ry="1.4" fill={PINK} {...thin} />
    {[-3, 0, 3].map((x) => (
      <circle key={x} cx={x} cy={x === 0 ? 3 : 0} r="1.2" fill={PINK} />
    ))}
  </g>
);
const lights = (
  <g>
    <path d="M-10 0 C -10 -8 10 -8 10 0 C 10 8 -8 8 -8 0 C -8 -5 7 -5 7 0" fill="none" stroke={GREEN} strokeWidth="1" />
    {[
      [-10, 0, "#ffb3c1"],
      [0, -6, "#ffe7a6"],
      [10, 0, "#a9d4ff"],
      [0, 6, "#b9f0c8"],
      [-8, 2, "#ffe7a6"],
      [7, 0, "#ffb3c1"],
    ].map(([x, y, f], i) => (
      <ellipse key={i} cx={x as number} cy={y as number} rx="1.2" ry="1.8" fill={f as string} stroke={INK} strokeWidth="0.4" />
    ))}
  </g>
);
const plant = (
  <g>
    {[-50, -20, 10, 40, 70, 160, 200, 230].map((a, i) => (
      <path key={a} transform={`rotate(${a})`} d={`M0 0 C -3 -6 -2 -${12 + (i % 3) * 2} 0 -${14 + (i % 3) * 2} C 2 -12 3 -6 0 0 Z`} fill={i % 2 ? GREEN : "#3f8f58"} {...thin} />
    ))}
    <circle r="7" fill="#c0603a" {...o} />
    <circle r="5" fill="#5e3a1e" />
  </g>
);

// ───────── The room ─────────

const LIGHTS = Array.from({ length: 17 }, (_, i) => [8 + i * 24, 7 + Math.sin(i * 0.9) * 4] as const);
const RUG_HEARTS = Array.from({ length: 36 }, (_, i) => {
  const a = (i / 36) * Math.PI * 2;
  return [210 + Math.cos(a) * 148, 395 + Math.sin(a) * 96] as const;
});
const QUILT_HEARTS = Array.from({ length: 30 }, (_, i) => [262 + (i % 6) * 25 + (Math.floor(i / 6) % 2) * 12, 456 + Math.floor(i / 6) * 30] as const);

/** Back to front. Things later in THINGS sit on top. */
export const XMAS_BACKDROP: ReactNode = (
  <g>
    {/* Wall: deep green paper with a faint gold heart pattern, a skirting board, then floorboards. */}
    <rect width="400" height="164" fill="#3c5a46" />
    {Array.from({ length: 48 }, (_, i) => (
      <path key={i} d={heartPath(10 + (i % 12) * 34 + (Math.floor(i / 12) % 2) * 17, 26 + Math.floor(i / 12) * 36, 6)} fill="#4a6d55" />
    ))}
    <rect y="158" width="400" height="8" fill="#e9d5b5" stroke={INK} strokeWidth="0.8" />
    <rect y="166" width="400" height="434" fill="#c98d5a" />
    {Array.from({ length: 17 }, (_, i) => (
      <path key={i} d={`M0 ${190 + i * 25} H400`} stroke="#a8703f" strokeWidth="1" />
    ))}
    {Array.from({ length: 17 }, (_, i) => (
      <path key={i} d={`M${(i * 97) % 400} ${166 + i * 25} v24`} stroke="#a8703f" strokeWidth="1" />
    ))}
    {/* String lights along the top of the wall. */}
    <path d={`M${LIGHTS.map(([x, y]) => `${x} ${y}`).join(" L")}`} fill="none" stroke={INK} strokeWidth="0.8" />
    {LIGHTS.map(([x, y], i) => (
      <g key={i} className="bulb" style={{ ["--b" as string]: `${(i * 0.37) % 2}s` }}>
        <circle cx={x} cy={y + 3} r="4.6" fill="#ffd98a" opacity="0.3" />
        <ellipse cx={x} cy={y + 3} rx="1.6" ry="2.4" fill={["#ffb3c1", "#ffe7a6", "#b9f0c8", "#a9d4ff"][i % 4]} stroke={INK} strokeWidth="0.4" />
      </g>
    ))}
    {/* The heart rug, with a ring of little hearts that hide heart-shaped things nicely. */}
    <ellipse cx="210" cy="395" rx="168" ry="112" fill="#f3e4cf" stroke={INK} strokeWidth="1.2" />
    <ellipse cx="210" cy="395" rx="156" ry="101" fill="none" stroke={RED} strokeWidth="2" strokeDasharray="6 4" />
    {RUG_HEARTS.map(([x, y], i) => (
      <path key={i} d={heartPath(x, y, 5)} fill={i % 3 ? PINK : "#e07a8a"} />
    ))}
  </g>
);

const thing = (id: string, x: number, y: number, art: ReactNode, rest: Partial<Thing> = {}): Thing => ({ id, x, y, art, ...rest });
const at = (x: number, y: number, art: ReactNode, rot = 0, s = 1) => <g transform={put(x, y, rot, s)}>{art}</g>;
const find = (item: ChristmasFindItem, x: number, y: number, art: ReactNode, rot = 0, s = 1): Thing =>
  thing(item, x, y, at(x, y, art, rot, s), { find: item });
const decoy = (id: string, x: number, y: number, art: ReactNode, line: string, rot = 0, s = 1): Thing =>
  thing(id, x, y, at(x, y, art, rot, s), { line });
const furniture = (id: string, x: number, y: number, art: ReactNode, line: string): Thing => thing(id, x, y, art, { free: true, line });

const GIFT_LINE = "A present! Not yet. Put it down. Slowly.";
const ORN_LINE = "A heart ornament. Gorgeous, but there are about a hundred of them.";
const BALL_LINE = "A bauble. Shiny. Not on the list.";
const ENVELOPE_LINE = "An envelope, but not the one. This one's a bill. Merry Christmas.";
const MUG_LINE = "Wrong mug. This one's mine and you know it.";
const CANE_LINE = "Just one candy cane. On its own. A bit sad, really.";
const COOKIE_LINE = "A cookie. Tempting. Not the one.";
const SOCK_LINE = "A stripy sock. Its partner is missing. Classic.";
const MITTEN_LINE = "Green mittens, a matching pair. You're looking for a lonely one.";
const POPCORN_LINE = "Popcorn. From the garland. Someone's been snacking on it.";
const RECORD_LINE = "A record, but not our song. Keep looking.";

export const XMAS_THINGS: Thing[] = [
  // ── The window, with snow outside.
  furniture(
    "window",
    200,
    68,
    <g>
      <rect x="148" y="16" width="104" height="104" rx="3" fill="#f7efe6" {...o} />
      <rect x="154" y="22" width="92" height="92" fill="#1d2550" />
      <path d="M154 96 C 180 88 210 92 246 86 V114 H154 Z" fill="#eef4fb" />
      <path d="M230 30 A 8 8 0 1 0 230 46 A 6 6 0 1 1 230 30 Z" fill="#fff4c9" />
      {[
        [166, 34],
        [190, 50],
        [176, 70],
        [214, 62],
        [236, 76],
        [200, 30],
        [162, 84],
        [222, 98],
      ].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="1.1" fill="#fff" />
      ))}
      <path d="M200 22 V114 M154 68 H246" stroke="#f7efe6" strokeWidth="3" />
      <path d="M140 14 C 150 50 144 96 154 124 L166 124 C 158 90 162 50 158 14 Z" fill={RED} {...o} />
      <path d="M260 14 C 250 50 256 96 246 124 L234 124 C 242 90 238 50 242 14 Z" fill={RED} {...o} />
      <rect x="144" y="118" width="112" height="7" rx="1.5" fill="#e8d6c0" {...o} />
    </g>,
    "The window. It's snowing. Of course it is.",
  ),
  // ── The fireplace, with a fire and a mantel.
  furniture(
    "fireplace",
    340,
    110,
    <g>
      <rect x="284" y="52" width="114" height="114" fill="#b4553e" {...o} />
      {Array.from({ length: 10 }, (_, r) => (
        <path key={r} d={`M284 ${62 + r * 10} H398`} stroke="#8e3c2a" strokeWidth="0.8" />
      ))}
      <rect x="304" y="92" width="74" height="74" rx="30" ry="30" fill="#2a1a14" {...o} />
      <path d="M314 166 C 316 150 326 146 324 132 C 334 140 334 128 340 120 C 344 134 356 134 352 146 C 362 142 364 154 368 166 Z" fill="#f0a030" />
      <path d="M326 166 C 328 156 334 154 336 146 C 342 152 348 156 350 166 Z" fill="#ffe08a" />
      <path d="M312 160 L370 166 M314 166 L368 158" stroke="#6b3a1f" strokeWidth="4" strokeLinecap="round" />
      <rect x="278" y="46" width="122" height="9" rx="2" fill="#e9d5b5" {...o} />
    </g>,
    "The fireplace. Toasty. Mind your socks.",
  ),
  // ── The tree, with its skirt and garland.
  furniture(
    "tree",
    78,
    170,
    <g>
      <ellipse cx="78" cy="306" rx="74" ry="16" fill={RED} {...o} />
      <rect x="70" y="282" width="16" height="22" fill="#6b3a1f" {...o} />
      {[
        [48, 108, 40],
        [56, 168, 90],
        [64, 228, 150],
        [72, 290, 212],
      ].map(([half = 0, base = 0, top = 0], i) => (
        <path
          key={i}
          d={`M78 ${top} L${78 + half} ${base} C ${78 + half / 2} ${base + 6} ${78 - half / 2} ${base + 6} ${78 - half} ${base} Z`}
          fill={i % 2 ? "#2b6e43" : GREEN}
          {...o}
        />
      ))}
      <path d="M44 100 C 62 112 90 112 112 96 M36 160 C 60 174 98 174 124 154 M26 222 C 60 236 100 236 134 214 M18 280 C 60 294 104 292 142 274" fill="none" stroke={GOLD} strokeWidth="1.6" />
      <path d={heartPath(78, 30, 22)} fill={GOLD} {...o} />
    </g>,
    "The tree. It's leaning a bit. That's character.",
  ),
  // ── The coffee table, on the rug.
  furniture(
    "table",
    215,
    366,
    <g>
      <rect x="136" y="318" width="158" height="98" rx="9" fill="#8a5530" {...o} />
      <rect x="142" y="324" width="146" height="86" rx="6" fill="none" stroke="#a8703f" strokeWidth="1.2" />
      <path d="M150 340 C 190 336 230 346 280 340 M150 392 C 200 398 240 388 282 394" fill="none" stroke="#7a4a28" strokeWidth="0.8" />
    </g>,
    "The coffee table. It has seen things. Mostly cocoa.",
  ),
  // ── The quilt in the corner, red with cream hearts.
  furniture(
    "quilt",
    330,
    520,
    <g>
      <path d="M246 440 C 290 430 360 436 400 432 V600 H252 C 244 560 256 500 246 440 Z" fill={RED} {...o} />
      {QUILT_HEARTS.map(([x, y], i) => (
        <path key={i} d={heartPath(x, y, 6)} fill={CREAM} opacity="0.85" />
      ))}
      <path d="M252 470 C 300 462 360 468 400 462 M254 530 C 300 524 360 532 400 526" fill="none" stroke={DEEP} strokeWidth="1" strokeDasharray="3 3" />
    </g>,
    "The quilt. Everything ends up on the quilt.",
  ),
  // ── The record player.
  furniture(
    "record-player",
    62,
    488,
    <g>
      <rect x="18" y="450" width="88" height="76" rx="5" fill="#7a4a28" {...o} />
      <circle cx="56" cy="488" r="28" fill="#1d1a18" {...o} />
      <circle cx="56" cy="488" r="9" fill={GOLD} {...thin} />
      <path d="M96 458 L94 494 L80 504" fill="none" stroke="#c0c6cc" strokeWidth="2" strokeLinecap="round" />
      <circle cx="96" cy="458" r="3" fill="#c0c6cc" {...thin} />
    </g>,
    "The record player. It only plays slow songs now. Wonder why.",
  ),
  furniture("pillow-1", 362, 452, at(362, 452, pillow("#f3d9a8"), -8), "A cushion. Fluffed. Do not unfluff."),
  furniture("pillow-2", 294, 596, at(294, 592, pillow(GREEN, 34, 18), 6), "Another cushion. We have too many. I regret nothing."),

  // ── Bigger clutter: a sled, an ornament box, a side table with a lamp, a plant, cushions on the rug.
  furniture(
    "sled",
    214,
    226,
    at(
      214,
      226,
      <g>
        <path d="M-44 14 H36 C 46 14 48 4 42 2" fill="none" stroke="#7a7f86" strokeWidth="2.4" strokeLinecap="round" />
        <rect x="-42" y="-12" width="80" height="22" rx="4" fill={RED} {...o} />
        {[-30, -14, 2, 18].map((x) => (
          <path key={x} d={`M${x} -12 V10`} stroke={DEEP} strokeWidth="1" />
        ))}
      </g>,
      -6,
    ),
    "A sled. No snow inside, sadly. Maybe tomorrow.",
  ),
  decoy("sled-gift-1", 196, 222, gift(16, 13, GREEN, GOLD), GIFT_LINE, 10),
  decoy("sled-gift-2", 222, 218, gift(13, 11, CREAM, RED), GIFT_LINE, -14),
  decoy("sled-yarn", 240, 226, yarn(RED), "A ball of red wool. I'm knitting you something. Don't look.", 0, 0.9),
  decoy("lantern", 268, 244, lantern, "A lantern. Glowy. Not on the list.", 8, 1.2),
  furniture(
    "ornament-box",
    176,
    268,
    at(176, 268, <g><rect x="-22" y="-12" width="44" height="24" rx="2" fill="#e9d5b5" {...o} /><path d="M-7.3 -12 V12 M7.3 -12 V12 M-22 0 H22" stroke="#b89a6a" strokeWidth="1" /></g>, 8),
    "A box of spare ornaments. Spare hearts. We have plenty.",
  ),
  decoy("box-orn-1", 162, 260, ball(RED, 3.6), BALL_LINE),
  decoy("box-orn-2", 176, 262, heartOrn(RED), ORN_LINE, 0, 0.7),
  decoy("box-orn-3", 190, 264, ball(GOLD, 3.4), BALL_LINE),
  decoy("box-orn-4", 160, 274, heartOrn(GOLD), "A gold ornament in the box. The one you want is on the tree.", 10, 0.6),
  decoy("box-orn-5", 176, 276, ball(GREEN, 3.4), BALL_LINE),
  decoy("box-orn-6", 190, 278, bell(false), "A spare bell, still in the box.", 0, 0.7),
  decoy("lights-coil", 260, 274, lights, "A tangle of fairy lights. Good luck untangling that.", 20),
  furniture(
    "side-table",
    360,
    276,
    at(360, 276, <g><circle r="24" fill="#8a5530" {...o} /><circle r="19" fill="none" stroke="#a8703f" strokeWidth="1" /></g>),
    "A side table. Holds tea. Has opinions.",
  ),
  decoy("teapot", 352, 272, teapot, "The teapot. It's always tea time. Not find-it time, though.", -10, 0.9),
  decoy("lamp", 372, 262, <g><circle r="7" fill="#f6e4b0" {...o} /><circle r="2" fill="#c9a24a" /></g>, "The lamp, from above. Bright idea, wrong thing."),
  decoy("table-cookie", 370, 286, cookie("heart"), "A heart cookie by the teapot. No XO on it, though.", 20, 0.8),
  furniture("plant", 386, 340, at(386, 340, plant, 0, 1.1), "A plant. It's thriving. Unlike the last three."),
  decoy("gift-right-1", 384, 382, gift(20, 16, GREEN, RED), GIFT_LINE, -8),
  decoy("gift-right-2", 390, 400, gift(14, 12, GOLD, RED), GIFT_LINE, 16),
  furniture("rug-cushion-1", 116, 380, at(116, 380, pillow(PINK, 26, 20), -18), "A pink cushion. For sitting on. Or hiding things under."),
  furniture("rug-cushion-2", 300, 304, at(300, 304, pillow("#f3d9a8", 24, 18), 22), "A cushion on the rug. Very plump."),
  furniture(
    "board-game",
    104,
    408,
    at(104, 408, <g><rect x="-14" y="-10" width="28" height="20" rx="1.5" fill="#3a5f8a" {...o} /><path d="M-14 0 H14 M0 -10 V10" stroke="#fff" strokeWidth="0.6" />{heart(-7, -4.6, 5, RED)}</g>, 8),
    "A board game. I will win. I always win. (I never win.)",
  ),
  decoy("die-1", 124, 398, die, "A die. You rolled a 2. Keep looking.", 20),
  decoy("die-2", 88, 418, die, "Another die. Still not lucky.", -30),
  decoy("playing-card-1", 300, 350, playingCard, "The ace of hearts. Not that kind of heart card.", 14),
  decoy("playing-card-2", 312, 364, playingCard, "A playing card. Hearts again. This house!", -20),
  decoy("playing-card-3", 196, 424, playingCard, "A heart card, but no kiss on it.", 40),
  decoy("yarn-1", 132, 472, yarn(GREEN), "A ball of green wool.", 0),
  decoy("yarn-2", 142, 486, yarn(PINK), "Pink wool. It looks like an ornament. It isn't.", 0, 0.9),
  decoy("lantern-2", 18, 590, lantern, "Another lantern. In the corner, glowing quietly.", -10),
  decoy("book-3", 50, 590, book(GREEN), "A cookbook. Mostly for cookies.", 10),
  decoy("popcorn-floor-1", 244, 304, popcorn, POPCORN_LINE),
  decoy("popcorn-floor-2", 162, 180, popcorn, POPCORN_LINE, 40),
  decoy("popcorn-floor-3", 120, 562, popcorn, POPCORN_LINE, 80),

  // ── Hanging from the ceiling, over the window: mistletoe, between holly.
  decoy("holly-1", 158, 12, holly, "Holly. Pointy, red berries. Not mistletoe, sadly."),
  find("mistletoe", 196, 16, mistletoe, 4, 0.9),
  decoy("holly-2", 238, 12, holly, "More holly. Mistletoe has white berries, you know.", 10),

  // ── On the wall: wreaths.
  decoy("wreath-round", 306, 24, wreath(false, 1.4), "A round wreath. Lovely. Wrong shape."),
  find("heart-wreath", 274, 34, wreath(true), -6, 0.75),
  decoy("wreath-small", 380, 26, wreath(false, 0.8), "A little wreath. The heart-shaped one is elsewhere."),

  // ── On the mantel.
  decoy("mantel-candle-1", 290, 38, candle(10), "A candle. Very romantic. Not on the list."),
  decoy("mantel-jar-1", 302, 41, jar("#c8a2d8"), "A candle in a jar. Smells like cookies. Wrong thing."),
  decoy("mantel-globe", 318, 40, globe("tree"), "A snow globe with a tree in it. Shake it all you like."),
  decoy("mantel-ginger", 334, 40, ginger, "A gingerbread man, all alone. Someone ate his date."),
  find("perfume", 349, 40, perfume, 0, 0.9),
  decoy("mantel-jar-2", 363, 41, jar("#f4b6c6"), "A pink candle jar. Smells like perfume. It isn't.", -4),
  decoy("mantel-candle-2", 376, 38, candle(12), "Another candle. Still not perfume."),
  decoy("mantel-holly", 390, 46, holly, "Holly on the mantel. Festive. Useless to you.", -20, 0.7),

  // ── Stockings hung by the chimney with care.
  decoy("stocking-star", 298, 70, stocking(RED, "star"), "A stocking with a star. Not ours."),
  find("heart-stocking", 322, 72, stocking(RED, "heart"), 4),
  decoy("stocking-stripes", 348, 70, stocking(CREAM, "stripes"), "A stripy stocking. The cat's, apparently."),
  decoy("stocking-flake", 374, 72, stocking(GREEN, "flake"), "A snowflake stocking. Close, but no."),

  // ── On the window sill.
  decoy("sill-poinsettia", 170, 112, poinsettia, "A poinsettia. Red, but not a rose.", 0, 0.8),
  decoy("sill-candle", 190, 112, candle(8), "A little candle on the sill. Cosy. Not it."),
  find("snow-globe-heart", 236, 112, globe("heart"), 0, 0.85),
  decoy("sill-pinecone", 216, 115, pinecone, "A pinecone. It's sap, not love.", 70, 0.8),

  // ── The tree's ornaments. Heart ornaments everywhere, one golden.
  decoy("orn-1", 70, 64, heartOrn(RED), ORN_LINE, 0, 0.8),
  decoy("orn-2", 96, 92, ball(GOLD), BALL_LINE),
  decoy("orn-3", 56, 96, heartOrn(DEEP), ORN_LINE, -8, 0.8),
  decoy("orn-4", 84, 122, heartOrn(RED), ORN_LINE, 6, 0.9),
  decoy("bird-1", 60, 134, bird(), "A little white bird, all on its own. Lonely."),
  decoy("orn-5", 108, 146, ball(RED), BALL_LINE),
  decoy("bell-1", 44, 156, bell(false), "A bell. It jingles. That's all it does."),
  decoy("orn-6", 76, 158, ball(GOLD, 3.4), BALL_LINE),
  find("lovebirds", 98, 176, lovebirds, 0, 0.85),
  decoy("orn-7", 120, 194, heartOrn(RED), ORN_LINE, 8, 0.9),
  decoy("cane-1", 36, 190, cane, CANE_LINE, 10, 0.9),
  decoy("orn-8", 58, 186, heartOrn(RED), ORN_LINE, -6, 0.9),
  find("gold-heart", 70, 212, heartOrn(GOLD), 4, 0.8),
  decoy("orn-9", 52, 220, ball(GOLD, 4.4), BALL_LINE),
  decoy("orn-10", 92, 226, heartOrn(DEEP), ORN_LINE, 0, 0.9),
  decoy("bird-2", 118, 236, bird(0, true), "Another lone bird. The pair is somewhere else."),
  decoy("cane-2", 30, 246, cane, CANE_LINE, -14, 0.9),
  decoy("orn-11", 60, 252, ball(RED, 4.4), BALL_LINE),
  decoy("bell-2", 102, 260, bell(false), "A plain bell. The one you want has a heart on it."),
  decoy("orn-12", 132, 268, heartOrn(RED), ORN_LINE, 10, 0.9),
  find("heart-bell", 40, 272, bell(true), -6, 0.85),
  decoy("orn-13", 80, 270, heartOrn(GOLD), "A gold ornament, but round on top. Look for the heart.", 0, 0.5),
  decoy("orn-14", 22, 284, ball(GOLD, 3.6), BALL_LINE),

  // ── Under the tree: a pile of presents.
  decoy("reindeer", 140, 280, reindeer, "A reindeer toy. Very soft. Not a bear.", -10, 0.9),
  decoy("gift-1", 30, 302, gift(22, 16, RED, GOLD), GIFT_LINE, -6),
  decoy("gift-2", 58, 316, gift(26, 20, GREEN, RED), GIFT_LINE, 4),
  decoy("gift-3", 88, 300, gift(18, 14, GOLD, RED), GIFT_LINE, -10),
  find("ring-box", 104, 324, gift(8, 7, DEEP, GOLD), 8, 1),
  decoy("gift-4", 122, 316, gift(26, 20, RED, "#fff"), GIFT_LINE, 6),
  decoy("gift-mini", 86, 330, gift(9, 8, RED, GOLD), "A tiny present. Tiny, red, wrong. The ring box is velvet.", -14),
  decoy("gift-5", 152, 302, gift(18, 16, CREAM, RED), GIFT_LINE, 12),
  decoy("gift-6", 40, 340, gift(24, 18, DEEP, GOLD), GIFT_LINE, -4),
  find("teddy", 150, 348, teddy, -16, 0.9),
  decoy("gift-7", 74, 352, gift(30, 20, RED, GREEN), GIFT_LINE, 3),
  decoy("gift-8", 112, 350, gift(22, 16, GOLD, DEEP), GIFT_LINE, -8),
  decoy("gift-9", 162, 336, gift(16, 22, GREEN, GOLD), GIFT_LINE, 18),
  decoy("gift-10", 18, 362, gift(16, 14, RED, "#fff"), GIFT_LINE, 10),

  // ── Floor by the fireplace: poinsettias, a basket of pinecones, and a rose.
  furniture("basket", 300, 200, at(300, 200, <g><ellipse rx="22" ry="12" fill="#c49a5a" {...o} /><path d="M-20 -2 C -8 4 8 4 20 -2 M-18 4 C -6 9 6 9 18 4" fill="none" stroke="#8a6a3a" strokeWidth="1" /></g>), "A basket of pinecones. Rustic. Smells like a forest."),
  decoy("pine-1", 292, 194, pinecone, "A pinecone. Prickly, like me before coffee.", 20),
  decoy("pine-2", 306, 192, pinecone, "Another pinecone.", -30),
  decoy("pine-3", 300, 202, pinecone, "Pinecone number three. They multiply.", 80),
  decoy("poinsettia-1", 346, 196, poinsettia, "A poinsettia. Red petals, wrong flower."),
  find("rose", 362, 214, rose, 64, 0.9),
  decoy("poinsettia-2", 382, 204, poinsettia, "Another poinsettia. Roses have a stem, you know.", 30),
  decoy("pine-4", 250, 214, pinecone, "A runaway pinecone.", 40),
  decoy("cane-floor-1", 200, 196, cane, CANE_LINE, 70),

  // ── The rug's left side: candy canes and books.
  decoy("book-1", 34, 404, book("#3a5f8a"), "A book. Probably a romance. Not on the list.", -8),
  decoy("book-2", 40, 396, book(RED), "Another book. We'll read it together. One day.", 6),
  decoy("cane-3", 58, 380, cane, CANE_LINE, 24),
  find("candy-cane-heart", 72, 420, caneHeart, -10, 0.9),
  decoy("cane-4", 92, 404, cane, CANE_LINE, -40),
  decoy("cane-5", 50, 438, cane, CANE_LINE, 90),
  decoy("padlock", 112, 432, padlock(false), "A padlock. Square. Unromantic. Locked for no reason."),
  find("love-lock", 26, 438, padlock(true), 14, 0.85),

  // ── On the coffee table.
  find("heart-mug", 160, 336, mug("#fff", "heart"), 0, 0.9),
  decoy("mug-star", 196, 332, mug("#fff", "star"), MUG_LINE),
  decoy("mug-stripes", 152, 372, mug("#fff", "stripes"), MUG_LINE, 20),
  decoy("mug-red", 278, 338, mug(RED, "none"), "A red mug. Red, not heart. Common mistake.", -10),
  decoy("candle-table", 244, 330, candle(9), "A candle. The table's on fire with romance."),
  decoy("plate", 222, 364, plate, "The cookie plate. Hands off until you've found them all."),
  decoy("cookie-star", 212, 356, cookie("star"), COOKIE_LINE, 10),
  decoy("cookie-heart", 232, 372, cookie("heart"), "A heart cookie, but no kisses on it. Keep looking.", -12),
  find("heart-cookie", 230, 352, cookie("heart", true), 14),
  decoy("cookie-round", 214, 374, cookie("round"), COOKIE_LINE),
  decoy("cookie-heart-2", 208, 342, cookie("heart"), "Another plain heart cookie. The one you want says XO.", 30, 0.9),
  decoy("ginger-1", 240, 362, ginger, "A gingerbread man. Single. Looking.", 20),
  decoy("coin-1", 268, 366, coin, "A chocolate coin. Gold, round, wrong."),
  find("locket", 282, 378, locket, 20, 0.9),
  decoy("coin-2", 276, 392, coin, "Another chocolate coin. The locket is heart-shaped."),
  decoy("env-dot", 152, 400, envelope("dot"), ENVELOPE_LINE, 12),
  decoy("card-tree", 186, 398, card("tree"), "A Christmas card. From your aunt. Lovely. Not it.", -14),
  find("kiss-card", 206, 404, card("lips"), 8, 0.9),
  decoy("env-stamp", 236, 400, envelope("stamp"), "A letter with a stamp. It's a Christmas card from the bank.", -6),
  find("love-letter", 262, 404, envelope("heart"), 10, 0.9),

  // ── The rug's right edge: chocolates among the tins.
  decoy("tin-1", 312, 420, tin(GREEN), "A biscuit tin. Full of sewing things. Always.", 0),
  find("chocolates", 336, 428, heartBox, -10, 0.9),
  decoy("tin-2", 318, 444, tin(RED), "A round tin. Chocolates come in hearts in this house.", 0, 0.9),
  decoy("ginger-2", 352, 410, ginger, "A lone gingerbread man. He's waiting for someone.", -20),

  // ── The rug's lower edge: the gingerbread couple and tickets.
  decoy("ginger-3", 150, 448, ginger, "Gingerbread, on his own. The couple holds hands.", 8),
  find("gingerbread-couple", 176, 440, gingerCouple, -6, 0.85),
  decoy("ginger-4", 200, 452, ginger, "Another gingerbread man. Not a couple. Yet.", 30),
  decoy("tag-1", 222, 446, tag, "A gift tag. Says “to you”. Still not it.", -20),
  find("tickets", 236, 464, ticket(true), 16, 0.85),
  decoy("ticket-1", 254, 446, ticket(false), "One ticket. You need two for a date.", -30, 0.85),
  decoy("polaroid-snow", 126, 452, polaroid("snow"), "A photo of snow. Very artistic. Not us.", -18),

  // ── The quilt: the cat, socks, mittens, an earring among the popcorn.
  decoy("sock-1", 268, 470, sock(CREAM, "stripes"), SOCK_LINE, -20),
  find("heart-sock", 384, 474, sock(CREAM, "heart"), 30, 0.9),
  decoy("popcorn-1", 300, 486, popcorn, POPCORN_LINE),
  find("earring", 312, 482, earring, 30, 0.9),
  decoy("popcorn-2", 322, 474, popcorn, POPCORN_LINE, 60),
  decoy("pearl-1", 296, 500, pearl, "A pearl from a broken necklace. The earring has a hook.", 0),
  decoy("popcorn-3", 340, 492, popcorn, POPCORN_LINE, 120),
  decoy("popcorn-4", 286, 476, popcorn, POPCORN_LINE, 30),
  find("polaroid-us", 372, 502, polaroid("us"), 12, 0.85),
  decoy("polaroid-tree", 354, 486, polaroid("tree"), "A photo of the tree. Taken from inside the tree. Odd.", -16, 0.85),
  decoy("mitten-1", 266, 520, mitten(GREEN, false), MITTEN_LINE, -10),
  decoy("mitten-2", 278, 528, mitten(GREEN, false), MITTEN_LINE, 14),
  find("cat", 326, 528, cat, -6, 1),
  find("lonely-mitten", 364, 554, mitten(RED, true), -24, 0.85),
  decoy("sock-2", 290, 562, sock(CREAM, "stripes"), SOCK_LINE, 50),
  decoy("slipper-1", 384, 584, slipper, "A slipper. Warm. Yours. Not on the list.", 20),
  decoy("slipper-2", 368, 590, slipper, "The other slipper. At least these two are together.", -10),

  // ── Around the record player: records, one with our song.
  decoy("record-1", 34, 548, record("plain", GOLD), RECORD_LINE),
  decoy("record-2", 70, 566, record("plain"), RECORD_LINE, 20),
  find("our-record", 120, 528, record("heart"), 30, 0.85),
  decoy("record-3", 132, 512, record("plain", "#5a86b8"), RECORD_LINE, 10, 0.8),
  decoy("record-4", 102, 584, record("heart", "#5a86b8"), "A record with a heart label, but blue. Ours is red.", -20, 0.85),

  // ── The wrapping station: rolls, ribbon, tape, scissors, hooks and a key.
  decoy("roll-1", 176, 512, roll(GREEN, CREAM), "Wrapping paper. We'll run out at 11 pm on the 24th.", -30),
  decoy("roll-2", 212, 528, roll(RED, "#fff"), "More wrapping paper. Where does it all go?", 20),
  decoy("spool-1", 154, 556, spool(RED), "A ribbon spool. Curly. Not it.", 0),
  decoy("spool-2", 244, 498, spool(GOLD), "Gold ribbon. You're getting distracted.", 40),
  decoy("tape", 192, 566, tape, "Sticky tape. The end is lost forever."),
  decoy("scissors", 220, 560, scissors, "Scissors. Never where you left them. Except now.", 30),
  decoy("hook-1", 238, 546, hook, "An ornament hook. Gold, small, wrong.", 40),
  find("key", 232, 576, key, -30, 0.85),
  decoy("hook-2", 252, 572, hook, "Another hook. The key has teeth.", -60),
  decoy("tag-2", 168, 588, tag, "A gift tag. Blank. Like my mind when you smile.", 10),
  decoy("cane-6", 138, 590, cane, CANE_LINE, -80),
];

export const XMAS_INFO: Record<ChristmasFindItem, { name: string; found: string; clue: string }> = {
  mistletoe: {
    name: "The mistletoe",
    found: "Mistletoe! You know what this means. Come here.",
    clue: "Look up, over the window. Green leaves, white berries. Not the pointy ones.",
  },
  "heart-wreath": {
    name: "The heart-shaped wreath",
    found: "A wreath in the shape of a heart. Like everything in this house.",
    clue: "On the wall by the window, there's a wreath that isn't round.",
  },
  perfume: {
    name: "The perfume",
    found: "The perfume. The one that smells like you.",
    clue: "On the mantel, hiding between candles that smell nice too.",
  },
  "heart-stocking": {
    name: "Our stocking",
    found: "Our stocking, the one with the heart. Santa knows.",
    clue: "Hanging by the chimney. Not the star, not the stripes, not the snowflake.",
  },
  "snow-globe-heart": {
    name: "The heart snow globe",
    found: "A snow globe with a heart inside. Shake it. It's snowing on us.",
    clue: "On the window sill. There's another globe in the room, but that one has a tree.",
  },
  lovebirds: {
    name: "The lovebirds",
    found: "Two little birds, kissing. On our tree. Cute.",
    clue: "In the tree. Two birds, together. The single ones are just lonely.",
  },
  "gold-heart": {
    name: "The golden heart ornament",
    found: "The golden heart! Only one on the whole tree.",
    clue: "The tree is full of hearts. Only one is gold. Look low down in the middle.",
  },
  "heart-bell": {
    name: "The heart bell",
    found: "The bell with a heart. It rings when you think of me.",
    clue: "Near the bottom of the tree, on the left. A bell, with a little something on it.",
  },
  "ring-box": {
    name: "The ring box",
    found: "A little velvet box. Don't open it. (Yet.)",
    clue: "In the pile of presents, something small and dark red isn't a present.",
  },
  teddy: {
    name: "The teddy bear",
    found: "The teddy, half buried in presents. He's fine. He likes it there.",
    clue: "Someone furry is hiding under the presents, at the edge of the pile.",
  },
  rose: {
    name: "The single rose",
    found: "One rose, for the one person.",
    clue: "By the fireplace, among the flowers that aren't roses.",
  },
  "candy-cane-heart": {
    name: "The candy cane heart",
    found: "Two candy canes making a heart. Sweet. Literally.",
    clue: "Candy canes on the floor by the books. Two of them are together.",
  },
  "love-lock": {
    name: "The love lock",
    found: "A heart-shaped padlock. Locked. I threw away the key. (I didn't. Find it.)",
    clue: "By the books on the left, a lock that's the shape of something else.",
  },
  "heart-mug": {
    name: "The heart mug",
    found: "My favourite mug, the one with the heart. You found it.",
    clue: "On the coffee table, among the mugs. Not the star, not the stripes.",
  },
  "heart-cookie": {
    name: "The XO cookie",
    found: "The cookie with kisses on it. You can eat it now.",
    clue: "On the cookie plate. Several hearts, but only one says XO.",
  },
  locket: {
    name: "The locket",
    found: "The locket on its little chain. There's a photo of us inside.",
    clue: "On the edge of the table, among the chocolate coins. Gold, on a chain.",
  },
  "kiss-card": {
    name: "The lipstick kiss card",
    found: "A card with a lipstick kiss. Guess whose.",
    clue: "Among the post on the table, a white card with something red on it.",
  },
  "love-letter": {
    name: "The love letter",
    found: "The love letter, sealed with a heart. Read it later. Slowly.",
    clue: "Envelopes on the table, but only one is sealed with a heart.",
  },
  chocolates: {
    name: "The box of chocolates",
    found: "Heart-shaped chocolates! Share them. Or don't. I won't tell.",
    clue: "Right of the table, near the round tins.",
  },
  "gingerbread-couple": {
    name: "The gingerbread couple",
    found: "Two gingerbread people holding hands. That's us, slightly burnt.",
    clue: "Below the table, at the edge of the rug. The single ones are all over the place.",
  },
  tickets: {
    name: "The two tickets",
    found: "Two tickets. For our next date. Hold on to them.",
    clue: "Near the gift tags, below the table. Two of something, not one.",
  },
  "heart-sock": {
    name: "The heart sock",
    found: "The heart sock! It was on the quilt, pretending to be a quilt heart.",
    clue: "On the quilt, top right. Cream, with a red heart, on a red quilt with cream hearts.",
  },
  earring: {
    name: "The earring",
    found: "My earring! I've been looking for that since last Christmas.",
    clue: "On the quilt, hiding in the popcorn. It's pearly, with a little gold hook.",
  },
  "polaroid-us": {
    name: "The photo of us",
    found: "The photo of us. We look happy. We are.",
    clue: "On the quilt, among the photos. The one with two faces and a heart.",
  },
  cat: {
    name: "The cat in a Santa hat",
    found: "The cat! Asleep on the quilt, wearing the hat. Don't wake him.",
    clue: "Curled up on the quilt. Orange. Asleep. In a hat.",
  },
  "lonely-mitten": {
    name: "The lonely mitten",
    found: "The lonely red mitten. Its partner is on my hand. Probably.",
    clue: "Red on red, on the quilt, near the bottom. It has a heart and no partner.",
  },
  "our-record": {
    name: "Our song",
    found: "Our song, on the red heart record. Put it on.",
    clue: "Records by the record player. Ours has a red heart label. Not the blue one.",
  },
  key: {
    name: "The little key",
    found: "The little key. It opens the love lock. And my heart. (Sorry.)",
    clue: "In the wrapping mess at the bottom, among the gold hooks. It has teeth.",
  },
};
