"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import { fillText } from "@/lib/calendar-view";
import type { GameConfig } from "@/lib/contracts/games";
import { onTree, roundPos, TREE_ORNAMENTS, TREE_SPOTS } from "@/lib/games/logic";
import { heartPath } from "../../scene/heart";
import { useDrag } from "./drag";
import type { GameProps } from "./GameHost";
import { GOLD, GOLD_LIGHT, GREEN, GREEN_DARK, IVORY } from "./Illustration";
import styles from "./games.module.css";

type Config = Extract<GameConfig, { type: "tree" }>;
type Pos = { x: number; y: number } | null;

/** Tree drawing, in a 200 × 250 box matching the `onTree` outline. */
const W = 200;
const H = 250;

/**
 * Decorate the tree: place five heart ornaments anywhere on it, by dragging
 * or by tapping an ornament and then the tree. Any arrangement completes it;
 * the final arrangement is saved and synchronized.
 */
export function TreeDecorating({ text, saved, setHint, onComplete }: GameProps<Config>) {
  const [spots, setSpots] = useState<Pos[]>(() =>
    Array.from({ length: TREE_ORNAMENTS }, (_, i) => saved?.ornaments[i] ?? null),
  );
  const [selected, setSelected] = useState<number | null>(null);
  const areaRef = useRef<HTMLDivElement>(null);
  const placed = spots.filter(Boolean).length;
  const full = placed === TREE_ORNAMENTS;

  useEffect(() => setHint(null), [setHint]);

  const place = (i: number, pos: Pos) => {
    setSpots((s) => s.map((p, k) => (k === i ? pos : p)));
    setSelected(null);
  };

  /** Fractions of the tree area for a viewport point, if it lands on the tree. */
  function treePoint(x: number, y: number): Pos {
    const box = areaRef.current?.getBoundingClientRect();
    if (!box) return null;
    const fx = (x - box.left) / box.width;
    const fy = (y - box.top) / box.height;
    return onTree(fx, fy) ? { x: roundPos(fx), y: roundPos(fy) } : null;
  }

  const drag = useDrag<number>((i, target, x, y) => {
    if (target?.closest("[data-zone='tray']")) return place(i, null);
    const pos = treePoint(x, y);
    if (pos) place(i, pos);
  });

  function tapTree(e: MouseEvent<HTMLDivElement>) {
    if (selected === null || e.target !== e.currentTarget) return;
    const pos = treePoint(e.clientX, e.clientY);
    if (pos) place(selected, pos);
  }

  const ornament = (i: number) => (
    <svg viewBox="-12 -14 24 26" aria-hidden="true" className={styles.ornamentArt}>
      <path d="M0 -13 V-8" stroke={GOLD} strokeWidth="1" />
      <rect x="-2.2" y="-9.5" width="4.4" height="3" rx="0.8" fill={GOLD} />
      <path d={heartPath(0, 2, 22)} className={i % 2 ? styles.ornamentGold : styles.ornamentRed} />
      <path d="M-6.5 -2.5 Q-5 -5.5 -2 -5.5" stroke="#fff" strokeOpacity="0.6" strokeWidth="1.2" fill="none" strokeLinecap="round" />
    </svg>
  );

  const label = (i: number) => fillText(text.treeOrnament, { n: i + 1 });

  return (
    <div className={styles.tree}>
      <p className={styles.progress} aria-live="polite" data-testid="game-progress">
        {fillText(text.treeProgress, { placed, total: TREE_ORNAMENTS })}
      </p>

      <div
        ref={areaRef}
        className={styles.treeArea}
        data-selecting={selected !== null || undefined}
        data-testid="tree-area"
        aria-label={text.treeArea}
        role="group"
        onClick={tapTree}
      >
        <TreeArt />
        {selected !== null &&
          TREE_SPOTS.filter((s) => !spots.some((p) => p && Math.hypot(p.x - s.x, p.y - s.y) < 0.05)).map((s, k) => (
            <button
              key={k}
              type="button"
              className={styles.treeSpot}
              style={{ left: `${s.x * 100}%`, top: `${s.y * 100}%` }}
              aria-label={text.treeSpot}
              onClick={() => place(selected, s)}
            />
          ))}
        {spots.map((p, i) =>
          p ? (
            <button
              key={i}
              type="button"
              className={styles.ornament}
              style={{ left: `${p.x * 100}%`, top: `${p.y * 100}%` }}
              data-ornament={i}
              data-placed=""
              data-selected={selected === i || undefined}
              aria-label={label(i)}
              aria-pressed={selected === i}
              onClick={() => setSelected(selected === i ? null : i)}
              {...drag(i)}
            >
              {ornament(i)}
            </button>
          ) : null,
        )}
      </div>

      <div className={styles.tray} data-zone="tray" data-testid="tree-tray">
        {spots.map((p, i) =>
          p ? null : (
            <button
              key={i}
              type="button"
              className={styles.ornament}
              data-ornament={i}
              data-selected={selected === i || undefined}
              aria-label={label(i)}
              aria-pressed={selected === i}
              onClick={() => setSelected(selected === i ? null : i)}
              {...drag(i)}
            >
              {ornament(i)}
            </button>
          ),
        )}
      </div>

      {full && (
        <button
          type="button"
          className={styles.primary}
          onClick={() => onComplete({ ornaments: spots.map((p) => ({ x: p!.x, y: p!.y })) })}
        >
          {text.treeFinish}
        </button>
      )}
    </div>
  );
}

function TreeArt() {
  const cx = W / 2;
  const top = 0.14 * H;
  const bottom = 0.86 * H;
  const tiers = 4;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={styles.treeSvg} aria-hidden="true">
      <ellipse cx={cx} cy={bottom + 18} rx="80" ry="10" fill={IVORY} opacity="0.7" />
      <rect x={cx - 9} y={bottom - 4} width="18" height="22" fill="#6b4a2a" />
      {Array.from({ length: tiers }, (_, i) => {
        const t = top + ((bottom - top) * i) / tiers - (i ? 10 : 0);
        const b = top + ((bottom - top) * (i + 1)) / tiers;
        const hw = (0.02 + ((b - top) / (bottom - top)) * 0.42) * W + 4;
        const tw = hw * 0.28;
        return (
          <g key={i}>
            <path d={`M${cx - tw} ${t} L${cx + tw} ${t} L${cx + hw} ${b} Q${cx} ${b + 8} ${cx - hw} ${b} Z`} fill={i % 2 ? GREEN : GREEN_DARK} />
            <path d={`M${cx} ${t} L${cx + hw} ${b} Q${cx} ${b + 8} ${cx} ${b + 4}Z`} fill="#000" opacity="0.12" />
            <path d={`M${cx - hw * 0.8} ${b - 6} Q${cx} ${b + 4} ${cx + hw * 0.8} ${b - 6}`} fill="none" stroke={GOLD} strokeWidth="1.2" strokeDasharray="1 4" strokeLinecap="round" />
          </g>
        );
      })}
      <path d={heartPath(cx, top - 6, 26)} fill={GOLD} stroke={GOLD_LIGHT} strokeWidth="1.4" />
      <path d={heartPath(cx, top - 6, 14)} fill={GOLD_LIGHT} opacity="0.6" />
    </svg>
  );
}
