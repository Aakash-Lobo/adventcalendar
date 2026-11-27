import { forwardRef } from "react";
import { heartPath } from "./heart";
import s from "./scene.module.css";

export type DoveLook = "left" | "right" | null;

/**
 * The perched dove (7A): an abstract paper-cut silhouette with gold-line
 * detailing. Quietly alive (breathing, blinks, small head tilts), briefly
 * looks toward a drawer, never flies, and is not a control.
 */
export const Dove = forwardRef<HTMLDivElement, { look: DoveLook }>(function Dove({ look }, ref) {
  return (
    <div ref={ref} className={s.dove} data-look={look ?? undefined} aria-hidden="true">
      <svg viewBox="0 0 132 100" className={s.doveSvg}>
        <defs>
          <linearGradient id="dove-paper" x1="0" y1="0" x2="0.4" y2="1">
            <stop offset="0" stopColor="#fffaf0" />
            <stop offset="0.65" stopColor="#f1e6cf" />
            <stop offset="1" stopColor="#dccaa6" />
          </linearGradient>
          <linearGradient id="dove-wing" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fbf4e4" />
            <stop offset="1" stopColor="#e3d2ad" />
          </linearGradient>
        </defs>

        {/* Feet grip the top frame (y = 100). */}
        <g className={s.doveFeet}>
          <path d="M58 82 L56 98 M56 98 L51 100 M56 98 L59 100" />
          <path d="M68 82 L68 98 M68 98 L63 100 M68 98 L71 100" />
        </g>

        <g className={s.doveTail}>
          <path
            d="M84 66 L126 80 L121 84 L124 89 L115 88 L116 94 L106 90 L80 76 Z"
            fill="url(#dove-wing)"
          />
          <path className={s.doveLine} d="M86 70 L120 83 M84 73 L113 88 M82 75 L104 89" />
        </g>

        <g className={s.doveBody}>
          <path
            d="M30 50 C28 36 42 30 56 34 C74 38 90 52 88 66 C86 80 66 86 50 83 C38 80 31 64 30 50 Z"
            fill="url(#dove-paper)"
          />
          <path className={s.doveLine} d="M34 60 C42 74 56 80 72 80" />
          {/* A small engraved heart on the breast: the calendar's motif. */}
          <path className={s.doveHeart} d={heartPath(45, 64, 9)} />
          <g className={s.doveWing}>
            <path
              d="M48 50 C60 38 82 40 98 56 C88 56 80 60 74 70 C64 66 54 62 48 50 Z"
              fill="url(#dove-wing)"
            />
            <path className={s.doveLine} d="M48 50 C60 38 82 40 98 56 C88 56 80 60 74 70 C64 66 54 62 48 50 Z" />
            <path className={s.doveLine} d="M58 52 C68 48 80 50 90 57 M62 58 C70 56 78 58 84 62" />
          </g>
        </g>

        <g className={s.doveHead}>
          <path d="M22 36 C22 26 30 20 38 21 C47 22 52 30 50 40 C48 48 40 52 32 50 C26 48 22 43 22 36 Z" fill="url(#dove-paper)" />
          <path className={s.doveLine} d="M44 24 C50 30 51 38 48 45" />
          <path className={s.doveBeak} d="M23 34 L12 37.5 L23 40 Z" />
          <g className={s.doveEye}>
            <circle cx="31" cy="33" r="2.1" />
          </g>
        </g>
      </svg>
    </div>
  );
});
