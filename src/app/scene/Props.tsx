import { heartPath, seeded } from "./heart";
import s from "./scene.module.css";

/*
 * Original scene props, drawn in SVG after the references' paper-craft
 * staging: a folded-paper Christmas tree (heart ornaments, heart topper),
 * a garlanded street lamp, and wrapped gifts in the cabinet's own colours.
 */

const FACETS = ["#f6e8c6", "#e9d3a0", "#dcc084", "#c8a86a"];

export function HeartTree({ className }: { className?: string }) {
  const cx = 150;
  const rand = seeded(24);
  const tiers = Array.from({ length: 6 }, (_, i) => {
    const top = 78 + i * 62;
    const bottom = top + 92;
    const hw = 36 + i * 20;
    const xs = [-1, -0.5, 0, 0.5, 1].map((f) => cx + f * hw);
    const ys = [bottom, bottom - 10, bottom + 2, bottom - 10, bottom];
    const tx = [-0.22, -0.11, 0, 0.11, 0.22].map((f) => cx + f * hw);
    const facets = [0, 1, 2, 3].map(
      (k) => `M${tx[k]} ${top} L${tx[k + 1]} ${top} L${xs[k + 1]} ${ys[k + 1]} L${xs[k]} ${ys[k]} Z`,
    );
    return { top, bottom, hw, facets };
  });

  const lights = tiers.flatMap((t, i) =>
    Array.from({ length: 4 + i }, (_, k) => {
      const f = (k + 0.5) / (4 + i) - 0.5;
      return { x: cx + f * t.hw * 1.7, y: t.bottom - 16 + Math.abs(f) * -8 + rand() * 6, d: (rand() * 4).toFixed(2) };
    }),
  );

  const hearts: { x: number; y: number; w: number; red: boolean }[] = [
    { x: 118, y: 160, w: 15, red: true },
    { x: 184, y: 214, w: 16, red: false },
    { x: 106, y: 262, w: 17, red: false },
    { x: 196, y: 300, w: 18, red: true },
    { x: 88, y: 352, w: 18, red: true },
    { x: 150, y: 330, w: 17, red: false },
    { x: 226, y: 392, w: 19, red: false },
    { x: 66, y: 424, w: 19, red: false },
    { x: 140, y: 446, w: 20, red: true },
    { x: 238, y: 470, w: 18, red: true },
  ];

  return (
    <svg viewBox="0 0 300 560" className={className} aria-hidden="true">
      <defs>
        <radialGradient id="tree-glow">
          <stop offset="0" stopColor="#ffe2a0" stopOpacity="0.85" />
          <stop offset="1" stopColor="#ffd27a" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="tree-heart-red" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#d8455a" />
          <stop offset="1" stopColor="#8e1a2c" />
        </linearGradient>
        <linearGradient id="tree-heart-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fbe7b0" />
          <stop offset="1" stopColor="#b48a3c" />
        </linearGradient>
      </defs>

      {/* Pot. */}
      <path d="M118 520 L124 552 H176 L182 520 Z" fill="#b8954f" />
      <path d="M112 512 H188 V524 H112 Z" fill="#d9b874" />

      {tiers.map((t, i) => (
        <g key={i}>
          {t.facets.map((d, k) => (
            <path key={k} d={d} fill={FACETS[k]} />
          ))}
          <path d={`M${cx - t.hw} ${t.bottom} L${cx - 0.22 * t.hw} ${t.top} M${cx + t.hw} ${t.bottom} L${cx + 0.22 * t.hw} ${t.top}`} stroke="#a88648" strokeOpacity="0.4" />
        </g>
      ))}

      <g className={s.treeLights}>
        {lights.map((l, i) => (
          <g key={i} style={{ animationDelay: `-${l.d}s` }}>
            <circle cx={l.x} cy={l.y} r="7" fill="url(#tree-glow)" />
            <circle cx={l.x} cy={l.y} r="1.8" fill="#fff4d6" />
          </g>
        ))}
      </g>

      {hearts.map((h) => (
        <g key={`${h.x}-${h.y}`}>
          <path d={`M${h.x} ${h.y - h.w * 0.9} V${h.y - h.w * 0.2}`} stroke="#8a6a32" strokeWidth="0.8" />
          <path d={heartPath(h.x, h.y, h.w)} fill={h.red ? "url(#tree-heart-red)" : "url(#tree-heart-gold)"} />
          <path d={heartPath(h.x - h.w * 0.12, h.y - h.w * 0.1, h.w * 0.3)} fill="#fff" opacity="0.35" />
        </g>
      ))}

      {/* Heart topper with its own glow. */}
      <circle cx={cx} cy="56" r="44" fill="url(#tree-glow)" className={s.topperGlow} />
      <path d={heartPath(cx, 58, 46)} fill="url(#tree-heart-red)" stroke="#f3d48a" strokeWidth="2.5" />
      <path d={heartPath(cx - 6, 52, 14)} fill="#fff" opacity="0.35" />
    </svg>
  );
}

export function Lamp({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 420" className={className} aria-hidden="true">
      <defs>
        <radialGradient id="lamp-glow">
          <stop offset="0" stopColor="#ffe6a8" stopOpacity="0.95" />
          <stop offset="0.35" stopColor="#ffc96a" stopOpacity="0.45" />
          <stop offset="1" stopColor="#ffb54a" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="lamp-metal" x1="0" x2="1">
          <stop offset="0" stopColor="#7a5c2a" />
          <stop offset="0.45" stopColor="#e6c77c" />
          <stop offset="1" stopColor="#8d6a30" />
        </linearGradient>
      </defs>
      <circle cx="60" cy="58" r="58" fill="url(#lamp-glow)" className={s.lampGlow} />
      <path d="M56 100 H64 V404 H56 Z" fill="url(#lamp-metal)" />
      <path d="M44 404 H76 V420 H44 Z" fill="url(#lamp-metal)" />
      <path d="M40 98 H80 L74 40 H46 Z" fill="#ffd98c" opacity="0.92" />
      <path d="M40 98 H80 L74 40 H46 Z M60 40 V98" fill="none" stroke="url(#lamp-metal)" strokeWidth="3" />
      <path d="M38 40 L60 22 L82 40 Z" fill="url(#lamp-metal)" />
      <circle cx="60" cy="18" r="4" fill="url(#lamp-metal)" />
      {/* Wreath with a heart, as on the references' lamp posts. */}
      <circle cx="60" cy="176" r="17" fill="none" stroke="#2f5a3a" strokeWidth="7" />
      <circle cx="60" cy="176" r="17" fill="none" stroke="#d4b16a" strokeWidth="1" strokeDasharray="2 5" />
      <path d={heartPath(60, 196, 12)} fill="#a8213a" />
    </svg>
  );
}

export function Gifts({ className, variant }: { className?: string; variant: "left" | "right" }) {
  const boxes =
    variant === "left"
      ? [
          { x: 8, y: 52, w: 84, h: 68, tone: "surface" },
          { x: 80, y: 84, w: 58, h: 36, tone: "raised" },
          { x: 22, y: 20, w: 44, h: 34, tone: "raised" },
        ]
      : [
          { x: 40, y: 48, w: 92, h: 72, tone: "raised" },
          { x: 2, y: 82, w: 52, h: 38, tone: "surface" },
        ];
  return (
    <svg viewBox="0 0 140 124" className={className} aria-hidden="true">
      {boxes.map((b, i) => (
        <g key={i}>
          <rect x={b.x} y={b.y} width={b.w} height={b.h} className={b.tone === "surface" ? s.giftSurface : s.giftRaised} />
          <rect x={b.x} y={b.y} width={b.w} height={b.h * 0.16} className={s.giftLid} />
          <path d={`M${b.x + b.w / 2} ${b.y} V${b.y + b.h} M${b.x} ${b.y + b.h * 0.5} H${b.x + b.w}`} className={s.giftRibbon} />
          <path
            d={`M${b.x + b.w / 2} ${b.y} C${b.x + b.w / 2 - 18} ${b.y - 16} ${b.x + b.w / 2 - 20} ${b.y + 2} ${b.x + b.w / 2} ${b.y} C${b.x + b.w / 2 + 18} ${b.y - 16} ${b.x + b.w / 2 + 20} ${b.y + 2} ${b.x + b.w / 2} ${b.y}`}
            className={s.giftBow}
          />
        </g>
      ))}
    </svg>
  );
}
