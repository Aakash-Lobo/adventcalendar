"use client";

import type { CSSProperties, ReactNode } from "react";
import { heartPath } from "./heart";
import styles from "./curtain.module.css";

export type CurtainState = "closed" | "opening";

/** How long the curtain takes to part, per opening variant. */
export const CURTAIN_MS = { first: 1400, returning: 600, skipped: 240, reduced: 160 } as const;

type Props = {
  state: CurtainState;
  /** Parting duration in ms (see CURTAIN_MS). */
  duration?: number;
  /** Reduced motion: a brief crossfade instead of parting. */
  reduced?: boolean;
  /** Change to make the closed curtain give a small shiver (wrong password). */
  shiver?: number;
  /** Gentle idle sway while closed (ambient motion on, tab visible). */
  sway?: boolean;
  /** Content shown on the closed curtain (the sign-in card). */
  children?: ReactNode;
};

/**
 * Full-screen red velvet theatre curtain with gold fringe and a valance.
 * An embroidered gold heart sits on the seam and splits in two as the
 * halves gather to the sides. Purely decorative: generic, never personal.
 */
export function Curtain({ state, duration = CURTAIN_MS.first, reduced = false, shiver = 0, sway = false, children }: Props) {
  return (
    <div
      className={styles.curtain}
      data-curtain={state}
      data-reduced={reduced || undefined}
      data-sway={(sway && state === "closed") || undefined}
      style={{ "--curtain-ms": `${duration}ms` } as CSSProperties}
    >
      <div key={shiver} className={styles.stage} data-shiver={shiver > 0 || undefined} aria-hidden="true">
        <div className={styles.spot} />
        {(["left", "right"] as const).map((side) => (
          <div key={side} className={styles.half} data-side={side}>
            <div className={styles.velvet} />
            <svg className={styles.heart} viewBox="0 0 64 64">
              <path d={heartPath(32, 33, 56)} />
              <path d={heartPath(32, 33, 40)} className={styles.heartInner} />
            </svg>
            <div className={styles.fringe} />
          </div>
        ))}
        <div className={styles.valance} />
      </div>
      {children && <div className={styles.content}>{children}</div>}
    </div>
  );
}
