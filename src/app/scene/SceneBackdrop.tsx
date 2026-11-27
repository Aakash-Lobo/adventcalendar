"use client";

import { useEffect, useRef } from "react";
import { VILLAGE } from "./Village";
import s from "./scene.module.css";

type Props = {
  /** Tab hidden: freeze every loop. */
  paused: boolean;
  /** Snow, sparkle, flicker, and drift (the effects toggle). */
  ambient: boolean;
  /** Opened days: that many extra village windows are lit. */
  lit?: number;
  /** Pointer parallax for the far layers. */
  parallax?: boolean;
};

const SPARKLES = [
  [8, 12, 0], [22, 30, 2.4], [35, 8, 5.1], [48, 22, 1.2], [62, 10, 3.8], [74, 28, 6.3],
  [86, 14, 0.7], [93, 36, 4.4], [15, 44, 7.2], [80, 46, 2.9], [55, 38, 5.8], [28, 18, 8.1],
] as const;

/**
 * The softly blurred, blue-hour village behind the cabinet: sky and stars,
 * fairy lights, bokeh, two rows of houses whose windows light up as days are
 * opened, pines, snowfield, slow snowfall, and occasional sparkles.
 */
export function SceneBackdrop({ paused, ambient, lit = 0, parallax = false }: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const v = VILLAGE;

  useEffect(() => {
    const root = rootRef.current;
    if (!parallax || !ambient || !root) return;
    let frame = 0;
    const onMove = (e: PointerEvent) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        root.style.setProperty("--px", (e.clientX / window.innerWidth - 0.5).toFixed(3));
        root.style.setProperty("--py", (e.clientY / window.innerHeight - 0.5).toFixed(3));
      });
    };
    window.addEventListener("pointermove", onMove);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onMove);
    };
  }, [parallax, ambient]);

  return (
    <div
      ref={rootRef}
      className={s.backdrop}
      data-paused={paused || undefined}
      data-ambient={ambient ? "on" : "off"}
      aria-hidden="true"
    >
      <div className={s.sky} />

      <svg className={`${s.layer} ${s.layerStars}`} viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice">
        {v.stars.map((st, i) => (
          <circle key={i} cx={st.x} cy={st.y} r={st.r} fill="#fff6dc" opacity={st.o} />
        ))}
      </svg>

      <div className={`${s.layer} ${s.layerBokeh}`}>
        {v.bokeh.map((b, i) => (
          <span
            key={i}
            className={s.bokeh}
            data-warm={b.warm || undefined}
            style={{
              left: `${b.x}%`,
              top: `${b.y}%`,
              width: b.r * 2,
              height: b.r * 2,
              opacity: b.o,
              animationDuration: `${b.d}s`,
              animationDelay: `-${(i * 3.7) % b.d}s`,
            }}
          />
        ))}
      </div>

      <svg className={`${s.layer} ${s.layerLights}`} viewBox="0 0 1600 900" preserveAspectRatio="xMidYMin slice">
        <defs>
          <radialGradient id="bulb">
            <stop offset="0" stopColor="#fff2c8" />
            <stop offset="0.3" stopColor="#ffd27a" stopOpacity="0.7" />
            <stop offset="1" stopColor="#ffb54a" stopOpacity="0" />
          </radialGradient>
        </defs>
        <path d="M-20 60 Q260 250 560 40" className={s.wire} />
        <path d="M1040 40 Q1340 250 1620 60" className={s.wire} />
        {Array.from({ length: 13 }, (_, i) => {
          const t = i / 12;
          const curve = (x0: number, x1: number, y0: number, y1: number) => ({
            x: (1 - t) ** 2 * x0 + 2 * (1 - t) * t * ((x0 + x1) / 2) + t * t * x1,
            y: (1 - t) ** 2 * y0 + 2 * (1 - t) * t * 250 + t * t * y1,
          });
          return [curve(-20, 560, 60, 40), curve(1040, 1620, 40, 60)].map((p, k) => (
            <circle key={`${i}-${k}`} cx={p.x} cy={p.y} r="16" fill="url(#bulb)" className={s.bulb} style={{ animationDelay: `-${(i * 1.3 + k) % 5}s` }} />
          ));
        })}
      </svg>

      <svg className={`${s.layer} ${s.layerVillage}`} viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice">
        <defs>
          <linearGradient id="hill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#3a4a6c" />
            <stop offset="1" stopColor="#1c2a46" />
          </linearGradient>
          <linearGradient id="snowfield" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#9fb0cc" />
            <stop offset="0.4" stopColor="#c9d4e6" />
            <stop offset="1" stopColor="#e8edf5" />
          </linearGradient>
          <radialGradient id="lamp-halo">
            <stop offset="0" stopColor="#ffe3a0" stopOpacity="0.9" />
            <stop offset="1" stopColor="#ffbe5c" stopOpacity="0" />
          </radialGradient>
        </defs>
        <path d="M0 620 Q200 560 420 590 T860 570 T1260 586 T1600 566 V900 H0 Z" fill="url(#hill)" />
        {v.farHouses.map((h, i) => (
          <g key={i}>
            <path d={h.body} fill={h.fill} />
            <path d={h.snow} fill="#c6d1e4" opacity="0.7" />
          </g>
        ))}
        {v.nearHouses.map((h, i) => (
          <g key={i}>
            <path d={h.body} fill={h.fill} />
            <path d={h.snow} fill="#dde5f1" opacity="0.85" />
          </g>
        ))}
        {v.windows.map((w, i) => (
          <rect key={i} x={w.x} y={w.y} width={w.w} height={w.h} rx="1.5" fill={w.lit ? "#ffcf7a" : "#26324c"} />
        ))}
        {v.progressWindows.map((w, i) => (
          <rect key={`p${i}`} x={w.x} y={w.y} width={w.w} height={w.h} rx="1.5" fill="#26324c" />
        ))}
        {v.lamps.map((l) => (
          <g key={l.x}>
            <circle cx={l.x} cy={l.y - 60} r="34" fill="url(#lamp-halo)" />
            <path d={`M${l.x} ${l.y} V${l.y - 56}`} stroke="#0c1424" strokeWidth="3" />
          </g>
        ))}
        {v.pines.map((p, i) => (
          <g key={i}>
            <path d={p.d} fill={p.fill} />
            <path d={p.snow} fill="#d8e1ee" opacity="0.6" />
          </g>
        ))}
        <path d="M0 690 Q400 664 800 680 T1600 672 V900 H0 Z" fill="url(#snowfield)" />
      </svg>

      {/* Unblurred glow layer: flickering windows and the progress windows. */}
      <svg className={`${s.layer} ${s.layerGlow}`} viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice">
        <defs>
          <radialGradient id="win-glow">
            <stop offset="0" stopColor="#ffe2a2" />
            <stop offset="0.45" stopColor="#ffc86a" stopOpacity="0.55" />
            <stop offset="1" stopColor="#ffb54a" stopOpacity="0" />
          </radialGradient>
        </defs>
        {v.windows
          .filter((w) => w.flicker)
          .map((w, i) => (
            <ellipse
              key={i}
              cx={w.x + w.w / 2}
              cy={w.y + w.h / 2}
              rx={w.w * 1.3}
              ry={w.h * 1.1}
              fill="url(#win-glow)"
              className={s.flicker}
              style={{ animationDelay: `-${(i * 2.3) % 7}s` }}
            />
          ))}
        {v.progressWindows.map((w, i) => (
          <ellipse
            key={i}
            cx={w.x + w.w / 2}
            cy={w.y + w.h / 2}
            rx={w.w * 1.2}
            ry={w.h * 1.05}
            fill="url(#win-glow)"
            className={s.progressWindow}
            data-lit={i < lit || undefined}
          />
        ))}
      </svg>

      {ambient && <Snowfall paused={paused} />}

      {ambient && (
        <div className={s.sparkles}>
          {SPARKLES.map(([x, y, d]) => (
            <svg key={`${x}-${y}`} viewBox="-10 -10 20 20" className={s.sparkle} style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${d}s` }}>
              <path d="M0 -10 L1.6 -1.6 L10 0 L1.6 1.6 L0 10 L-1.6 1.6 L-10 0 L-1.6 -1.6 Z" />
            </svg>
          ))}
        </div>
      )}
      <div className={s.vignette} />
    </div>
  );
}

/** Slow, gentle snowfall on one canvas; stops entirely while the tab is hidden. */
function Snowfall({ paused }: { paused: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || paused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let w = 0;
    let h = 0;
    let flakes: { x: number; y: number; r: number; vy: number; drift: number; phase: number; o: number }[] = [];
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.min(120, Math.round((w * h) / 12000));
      flakes = Array.from({ length: count }, () => {
        const depth = Math.random();
        return {
          x: Math.random() * w,
          y: Math.random() * h,
          r: 0.8 + depth * 2.4,
          vy: 8 + depth * 22,
          drift: 6 + Math.random() * 14,
          phase: Math.random() * Math.PI * 2,
          o: 0.35 + depth * 0.5,
        };
      });
    };
    resize();
    window.addEventListener("resize", resize);

    let last = performance.now();
    let frame = requestAnimationFrame(function tick(now) {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = "#ffffff";
      for (const f of flakes) {
        f.y += f.vy * dt;
        f.phase += dt * 0.6;
        const x = f.x + Math.sin(f.phase) * f.drift;
        if (f.y > h + 4) {
          f.y = -4;
          f.x = Math.random() * w;
        }
        ctx.globalAlpha = f.o;
        ctx.beginPath();
        ctx.arc(x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
      frame = requestAnimationFrame(tick);
    });

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
    };
  }, [paused]);

  return <canvas ref={ref} className={s.snow} />;
}
