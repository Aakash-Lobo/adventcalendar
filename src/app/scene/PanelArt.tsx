import { heartPath, wreathPath } from "./heart";
import s from "./scene.module.css";

/*
 * Gold-foil engravings for the inside faces of the outer panels, after the
 * references' arrangement: a festive townhouse street on the left, a tall
 * Christmas tree on the right. Original line art; every ornament is a heart
 * and the tree carries a heart topper instead of a star.
 */

function Win({ x, y, w, h, arch = false }: { x: number; y: number; w: number; h: number; arch?: boolean }) {
  const top = arch ? `M${x} ${y + w / 2} A${w / 2} ${w / 2} 0 0 1 ${x + w} ${y + w / 2}` : `M${x} ${y} H${x + w}`;
  return (
    <g>
      <path d={`${top} V${y + h} H${x} Z`} />
      <path d={`M${x + w / 2} ${y + (arch ? w / 2 : 0)} V${y + h} M${x} ${y + h * 0.55} H${x + w}`} className={s.fine} />
      <path d={`M${x - 3} ${y + h + 3} H${x + w + 3}`} />
    </g>
  );
}

function Wreath({ cx, cy, r }: { cx: number; cy: number; r: number }) {
  return (
    <g>
      <path d={wreathPath(cx, cy, r, 16, r * 0.62)} className={s.foil} />
      <path d={heartPath(cx, cy + r + 1, r * 0.6)} className={s.foil} />
    </g>
  );
}

/** Shared foil gradient (a light sweep across the panel) and engraving hatch. */
function FoilDefs() {
  return (
    <defs>
      <linearGradient id="panel-foil" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="200" y2="520">
        <stop offset="0" style={{ stopColor: "var(--trim-highlight)" }} />
        <stop offset="0.35" style={{ stopColor: "var(--trim)" }} />
        <stop offset="0.55" style={{ stopColor: "var(--trim-highlight)" }} />
        <stop offset="0.8" style={{ stopColor: "var(--trim)" }} />
        <stop offset="1" style={{ stopColor: "var(--seal-dark)" }} />
      </linearGradient>
      <pattern id="panel-hatch" width="3.2" height="3.2" patternUnits="userSpaceOnUse" patternTransform="rotate(40)">
        <path d="M0 0 V3.2" stroke="url(#panel-foil)" strokeWidth="0.55" />
      </pattern>
    </defs>
  );
}

/** Hanging heart ornaments on fine threads, filling the panel's upper third. */
function HangingHearts({ xs }: { xs: [number, number][] }) {
  return (
    <g>
      <path d="M6 18 Q100 40 194 18" className={s.lights} />
      {xs.map(([x, len]) => (
        <g key={x}>
          <path d={`M${x} 24 V${24 + len}`} className={s.fine} />
          <path d={heartPath(x, 24 + len + 5, 10)} className={s.foil} />
        </g>
      ))}
      {[30, 64, 136, 170].map((x, i) => (
        <path
          key={x}
          d={`M${x} ${60 + (i % 2) * 18} l1.4 3.6 l3.6 1.4 l-3.6 1.4 l-1.4 3.6 l-1.4 -3.6 l-3.6 -1.4 l3.6 -1.4z`}
          className={s.foil}
        />
      ))}
    </g>
  );
}

function Lamp({ x, base, top }: { x: number; base: number; top: number }) {
  return (
    <g>
      <path d={`M${x} ${base} V${top + 26} M${x - 6} ${base} H${x + 6} M${x - 3} ${base - 8} H${x + 3}`} />
      <path d={`M${x - 8} ${top + 26} H${x + 8} L${x + 6} ${top + 8} H${x - 6} Z`} />
      <path d={`M${x - 8} ${top + 8} L${x} ${top} L${x + 8} ${top + 8}`} />
      <rect x={x - 4} y={top + 11} width="8" height="12" className={s.glowPane} />
      <Wreath cx={x} cy={top + 60} r={8} />
    </g>
  );
}

export function LeftPanelArt() {
  return (
    <svg viewBox="0 0 200 520" className={s.engraving} preserveAspectRatio="xMidYMax meet" aria-hidden="true">
      <FoilDefs />
      <HangingHearts xs={[[20, 10], [48, 26], [150, 20], [178, 8]]} />
      {/* Tall townhouse with a stepped gable and chimney. */}
      <path d="M30 128 L30 96 L46 96 L46 70 L66 54 L86 70 L86 96 L102 96 L102 128 Z" fill="url(#panel-hatch)" stroke="none" />
      <rect x="12" y="128" width="108" height="8" fill="url(#panel-hatch)" stroke="none" />
      <rect x="12" y="366" width="108" height="6" fill="url(#panel-hatch)" stroke="none" />
      <path className={s.bold} d="M16 500 V128 L30 128 L30 96 L46 96 L46 70 L66 54 L86 70 L86 96 L102 96 L102 128 L116 128 V500" />
      <path d="M82 62 V40 H94 V72" />
      <path d="M12 128 H120 M12 136 H120" className={s.fine} />
      <path d="M16 140 Q42 156 66 140 Q90 156 116 140" />
      {[29, 53, 79, 103].map((x) => (
        <path key={x} d={heartPath(x, 152, 6)} className={s.foil} />
      ))}
      <circle cx="66" cy="84" r="9" className={s.fine} />
      <path d={heartPath(66, 84, 9)} className={s.foil} />
      {[150, 222, 294].map((y) =>
        [26, 56, 86].map((x) => <Win key={`${x}-${y}`} x={x} y={y} w={20} h={46} arch />),
      )}
      {/* A tiny heart tree glimpsed through the upper middle window. */}
      <path d="M66 162 L59 188 H73 Z" className={s.foil} />
      <path d="M12 366 H120 M12 372 H120" className={s.fine} />
      {/* Shop front with a wreathed door. */}
      <path d="M50 500 V430 A16 16 0 0 1 82 430 V500" />
      <Wreath cx={66} cy={438} r={10} />
      <rect x="22" y="400" width="20" height="62" />
      <rect x="90" y="400" width="20" height="62" />
      <path d="M22 431 H42 M90 431 H110" className={s.fine} />
      <path d="M18 392 Q42 404 66 392 Q90 404 114 392" />
      {[30, 54, 78, 102].map((x) => (
        <path key={x} d={heartPath(x, 404, 6)} className={s.foil} />
      ))}

      {/* Neighbouring house with a balustrade and garlanded balcony. */}
      <path className={s.bold} d="M116 500 V178 H186 V500" />
      <rect x="114" y="160" width="74" height="10" fill="url(#panel-hatch)" stroke="none" />
      <path d="M112 178 H190 M114 170 H188 M120 170 V160 H182 V170" className={s.fine} />
      {[124, 136, 148, 160, 172].map((x) => (
        <path key={x} d={`M${x} 160 V170`} className={s.fine} />
      ))}
      {[200, 270].map((y) => [126, 156].map((x) => <Win key={`${x}-${y}`} x={x} y={y} w={20} h={42} />))}
      <path d="M118 346 H186 M118 352 H186" />
      {[124, 138, 152, 166, 180].map((x) => (
        <path key={x} d={`M${x} 352 V368`} className={s.fine} />
      ))}
      <path d="M118 368 H186" />
      <path d="M120 342 Q136 354 152 342 Q168 354 184 342" />
      <Win x={128} y={392} w={18} h={56} arch />
      <Win x={156} y={392} w={18} h={56} arch />

      <Lamp x={192} base={500} top={300} />
      {/* Snowy pavement. */}
      <path d="M4 500 H196 M10 508 H190" />
    </svg>
  );
}

export function RightPanelArt() {
  // A tiered fir, wider at each tier, built from one outline.
  const cx = 112;
  const tiers = 6;
  const right: string[] = [];
  const left: string[] = [];
  for (let i = 0; i < tiers; i++) {
    const yb = 96 + (i + 1) * 54;
    const hw = 24 + i * 13;
    const hwIn = i < tiers - 1 ? hw * 0.62 : hw;
    right.push(`L${cx + hw} ${yb}`, `L${cx + hwIn} ${yb}`);
    left.unshift(`L${cx - hwIn} ${yb}`, `L${cx - hw} ${yb}`);
  }
  // The last tier's step-in is not used; close across the base.
  const outline = `M${cx} 92 ${right.slice(0, -1).join(" ")} L${cx - (24 + (tiers - 1) * 13)} ${96 + tiers * 54} ${left.slice(2).join(" ")} Z`;

  const swags = Array.from({ length: tiers }, (_, i) => {
    const y = 120 + i * 54;
    const hw = 18 + i * 13;
    return `M${cx - hw} ${y} Q${cx} ${y + 22} ${cx + hw} ${y + 4}`;
  });

  const hearts: [number, number, number][] = [
    [104, 136, 8], [124, 176, 9], [96, 196, 8], [132, 226, 9], [88, 244, 9], [116, 262, 10],
    [146, 282, 9], [76, 298, 10], [104, 318, 10], [134, 330, 10], [160, 350, 9], [66, 352, 9],
    [92, 374, 11], [124, 382, 10], [56, 404, 9], [152, 408, 10], [168, 432, 9], [80, 428, 10],
  ];

  return (
    <svg viewBox="0 0 200 520" className={s.engraving} preserveAspectRatio="xMidYMax meet" aria-hidden="true">
      <FoilDefs />
      <HangingHearts xs={[[22, 14], [46, 30], [170, 28], [186, 12]]} />
      <clipPath id="tree-shade">
        <rect x={cx} y="80" width="120" height="400" />
      </clipPath>
      <path d={outline} fill="url(#panel-hatch)" stroke="none" clipPath="url(#tree-shade)" />
      <path d={outline} className={s.bold} />
      {swags.map((d) => (
        <path key={d} d={d} className={s.lights} />
      ))}
      {hearts.map(([x, y, w]) => (
        <path key={`${x}-${y}`} d={heartPath(x, y, w)} className={s.foil} />
      ))}
      {/* Heart topper with a soft radiance. */}
      <g className={s.topperRays}>
        {Array.from({ length: 12 }, (_, i) => {
          const a = (i / 12) * Math.PI * 2;
          return (
            <path
              key={i}
              d={`M${(cx + Math.cos(a) * 16).toFixed(1)} ${(78 + Math.sin(a) * 16).toFixed(1)} L${(cx + Math.cos(a) * 24).toFixed(1)} ${(78 + Math.sin(a) * 24).toFixed(1)}`}
            />
          );
        })}
      </g>
      <path d={heartPath(cx, 78, 22)} className={s.foil} />
      <path d={`M${cx - 8} ${420} V446 H${cx + 8} V420`} />

      {/* Gifts and a little row of houses at the tree's foot. */}
      <rect x="64" y="452" width="30" height="40" fill="url(#panel-hatch)" />
      <path d="M79 452 V492 M64 468 H94 M79 452 Q70 440 74 446 M79 452 Q88 440 84 446" />
      <rect x="128" y="458" width="40" height="34" />
      <path d="M148 458 V492 M128 472 H168" />
      <rect x="98" y="470" width="24" height="22" />
      <path d="M110 470 V492" className={s.fine} />
      <path d="M8 492 V456 L24 440 L40 456 V492 M16 470 h8 v10 h-8 Z" />
      <path d="M172 492 V462 L184 450 L196 462 V492" />

      <Lamp x={26} base={492} top={290} />
      <path d="M4 492 H196 M10 500 H190" />
    </svg>
  );
}

/** The closed cabinet's emblem: a gold wreath with a heart clasp, split across both panels. */
export function CoverEmblem() {
  const r = 46;
  return (
    <svg viewBox="0 0 120 120" className={s.emblem} aria-hidden="true">
      <circle cx="60" cy="60" r={r + 9} className={s.fine} />
      <circle cx="60" cy="60" r={r - 9} className={s.fine} />
      <path d={wreathPath(60, 60, r, 36, 9)} className={s.emblemLeaves} />
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
        const a = (i / 8) * Math.PI * 2 + 0.2;
        return <path key={i} d={heartPath(60 + Math.cos(a) * r, 60 + Math.sin(a) * r, 6)} className={s.foil} />;
      })}
    </svg>
  );
}
