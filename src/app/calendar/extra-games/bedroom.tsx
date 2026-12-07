import type { ReactNode } from "react";
import type { FindItem } from "@/lib/contracts/extra-games-new";
import { heartPath } from "../../scene/heart";

/**
 * The find-it bedroom: an original, love-themed room drawn on a 400 × 300
 * box, from the back wall forward, so things overlap the way they would in a
 * real messy room. Composition after cosy hidden-object bedrooms: string
 * lights across the wall, a night window, the bed in the middle, nightstands
 * and a dresser full of small things, and clutter on the floor.
 *
 * Every tappable thing has an id; `find` marks the ones that can be put on
 * the list. Furniture answers a tap without costing a heart; small decoys
 * that look like the real thing do cost one.
 */

export const ROOM_W = 400;
export const ROOM_H = 300;

export type Thing = {
  id: string;
  /** Centre, in room units, for near-miss taps and found rings. */
  x: number;
  y: number;
  art: ReactNode;
  find?: FindItem;
  /** Furniture: tapping it costs nothing. */
  free?: boolean;
  /** What a tap on a decoy or furniture says. */
  line?: string;
};

export const FIND_INFO: Record<FindItem, { name: string; found: string; clue: string }> = {
  "love-letter": {
    name: "The love letter",
    found: "The love letter! Hidden under the bed, like all good secrets.",
    clue: "Something sealed with a heart is hiding where the monsters live.",
  },
  "ring-box": {
    name: "The ring box",
    found: "A little velvet box. Don't open it. (Yet.)",
    clue: "Something small and red is hiding behind a good read, by the bed.",
  },
  "heart-mug": {
    name: "The heart mug",
    found: "My favourite mug, the one with the heart. You found it.",
    clue: "Two mugs walk into a nightstand. Only one of them is in love.",
  },
  teddy: {
    name: "The teddy bear",
    found: "The teddy! It's been guarding your pillow.",
    clue: "Someone furry is guarding a pillow. Not the bunny.",
  },
  rose: {
    name: "The single rose",
    found: "One rose, for the one person.",
    clue: "Something red is enjoying the view of the moon.",
  },
  perfume: {
    name: "The perfume",
    found: "The perfume. The one that smells like you.",
    clue: "It smells like you, and it's checking itself in the mirror.",
  },
  polaroid: {
    name: "Our polaroid",
    found: "Our photo. We look adorable. Obviously.",
    clue: "Hanging out with some sunsets and mountains, there's one photo of us.",
  },
  "heart-sock": {
    name: "The heart sock",
    found: "The sock with the heart on it. Its partner is still missing. Typical.",
    clue: "A sock with a heart lies near the edge of the rug. Not the plain one.",
  },
  lipstick: {
    name: "The lipstick",
    found: "The lipstick. Tiny, red, dangerous.",
    clue: "Something tiny and red is standing among the bottles on the dresser.",
  },
  chocolates: {
    name: "The box of chocolates",
    found: "Chocolates! Hidden under the nightstand. Smart. Sneaky.",
    clue: "Something sweet is hiding underneath where the mugs sleep.",
  },
  key: {
    name: "The little key",
    found: "The little key. It opens my heart. And the shed.",
    clue: "Something golden is lying flat on top of the books, up high.",
  },
  earring: {
    name: "The earring",
    found: "One earring! Where's the other? Where are they ever?",
    clue: "Something sparkly is in the little dish on the dresser.",
  },
  headphones: {
    name: "The headphones",
    found: "The headphones, hanging off the bed. Our songs are still in them.",
    clue: "Something you listen with is hanging from a corner of the bed.",
  },
  cat: {
    name: "The cat",
    found: "The cat! Asleep on the bed, as is tradition.",
    clue: "Someone furry is napping at the foot of the bed.",
  },
};

const lights = [
  [8, 14],
  [34, 24],
  [60, 31],
  [86, 36],
  [112, 38],
  [138, 37],
  [164, 33],
  [190, 26],
  [214, 19],
  [238, 24],
  [262, 30],
  [288, 35],
  [314, 36],
  [340, 33],
  [366, 27],
  [392, 19],
] as const;

const polaroid = (x: number, y: number, inner: ReactNode, tilt: number) => (
  <g transform={`rotate(${tilt} ${x + 6} ${y})`}>
    <rect x={x} y={y} width="12" height="15" fill="#fffdf6" stroke="#d8ccb4" strokeWidth="0.4" />
    <svg x={x + 1.2} y={y + 1.2} width="9.6" height="9.6" viewBox="0 0 10 10">
      {inner}
    </svg>
    <rect x={x + 4.6} y={y - 2.2} width="2.8" height="3.4" fill="#c9a24a" />
  </g>
);

/** Back to front. Things later in the list sit on top. */
export const BACKDROP: ReactNode = (
  <g>
    {/* Wall with a faint heart wallpaper, skirting and floorboards. */}
    <rect width="400" height="206" fill="#f2dcd2" />
    {Array.from({ length: 40 }, (_, i) => (
      <path key={i} d={heartPath(14 + (i % 10) * 40 + (Math.floor(i / 10) % 2) * 20, 52 + Math.floor(i / 10) * 44, 7)} fill="#e9c6bb" />
    ))}
    <rect y="200" width="400" height="8" fill="#e6c7a5" />
    <rect y="208" width="400" height="92" fill="#b8875a" />
    {[226, 246, 268, 290].map((y) => (
      <path key={y} d={`M0 ${y} H400`} stroke="#a2744b" strokeWidth="1" />
    ))}
    {[40, 130, 210, 300, 370].map((x, i) => (
      <path key={x} d={`M${x} ${[208, 226, 246, 268, 290][i % 4]} v20`} stroke="#a2744b" strokeWidth="1" />
    ))}
    {/* String lights across the wall. */}
    <path
      d={`M${lights.map(([x, y]) => `${x} ${y}`).join(" L")}`}
      fill="none"
      stroke="#5a4636"
      strokeWidth="0.8"
      strokeLinejoin="round"
    />
    {lights.map(([x, y], i) => (
      <g key={i} className="bulb" style={{ ["--b" as string]: `${(i * 0.31) % 1.8}s` }}>
        <circle cx={x} cy={y + 3} r="5" fill="#ffd98a" opacity="0.28" />
        <circle cx={x} cy={y + 3} r="2" fill={i % 3 === 0 ? "#ffb3c1" : "#ffe7a6"} />
      </g>
    ))}
    {/* A heart rug. */}
    <path d={heartPath(196, 262, 120)} transform="translate(196 262) scale(1 0.45) translate(-196 -262)" fill="#d98a94" stroke="#c06c78" strokeWidth="2" />
  </g>
);

export const THINGS: Thing[] = [
  // ── The window, with curtains, the moon and a sill.
  {
    id: "window",
    x: 57,
    y: 72,
    free: true,
    line: "That's the window. The moon says hi.",
    art: (
      <g>
        <rect x="22" y="26" width="70" height="90" rx="2" fill="#f7efe6" />
        <rect x="27" y="31" width="60" height="80" fill="#1d2550" />
        <path d="M72 38 A 9 9 0 1 0 72 56 A 7 7 0 1 1 72 38 Z" fill="#fff4c9" />
        {[
          [36, 44],
          [48, 62],
          [40, 86],
          [62, 78],
          [78, 96],
          [55, 40],
        ].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="0.9" fill="#fff" />
        ))}
        <path d="M57 31 V111 M27 71 H87" stroke="#f7efe6" strokeWidth="3" />
        <path d="M10 22 H104" stroke="#8a6a3a" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M12 22 C 22 50 14 90 24 120 L36 120 C 30 90 34 50 30 22 Z" fill="#c45a6c" />
        <path d="M102 22 C 92 50 100 90 90 120 L78 120 C 84 90 80 50 84 22 Z" fill="#c45a6c" />
        <rect x="16" y="116" width="82" height="5" rx="1" fill="#e8d6c0" />
      </g>
    ),
  },
  {
    id: "plant",
    x: 33,
    y: 106,
    line: "A plant. It's thriving, unlike the last three.",
    art: (
      <g>
        <path d="M28 116 L29 108 L38 108 L39 116 Z" fill="#c8794a" />
        <path d="M33 108 C 26 100 28 94 31 98 C 32 92 36 92 35 99 C 40 94 42 100 34 108" fill="#5e9a5e" />
      </g>
    ),
  },
  {
    id: "rose",
    find: "rose",
    x: 82,
    y: 104,
    art: (
      <g>
        <path d="M80 116 C 78 112 79 109 80 108 L84 108 C 85 109 86 112 84 116 Z" fill="#cfe4ea" opacity="0.9" />
        <path d="M82 108 L82 99" stroke="#4f8a4f" strokeWidth="0.9" />
        <path d="M82 103 C 85 101 86 102 86 103 C 84 104 83 104 82 103" fill="#4f8a4f" />
        <circle cx="82" cy="97.5" r="2.6" fill="#c0283c" />
        <path d="M80.6 97 C 81.5 95.8 83 96 83.4 97.4" fill="none" stroke="#8a1424" strokeWidth="0.5" />
      </g>
    ),
  },

  // ── The shelf above the bed.
  {
    id: "shelf",
    x: 178,
    y: 68,
    free: true,
    line: "That's a shelf. It's holding up fine, thanks for asking.",
    art: (
      <g>
        <rect x="116" y="66" width="124" height="5" rx="1" fill="#9a6a44" />
        <path d="M124 71 L124 78 L132 71 M232 71 L232 78 L224 71" fill="none" stroke="#7a5034" strokeWidth="1.6" />
      </g>
    ),
  },
  {
    id: "books-shelf",
    x: 136,
    y: 56,
    line: "Books. One of them is about love. The others are about snacks.",
    art: (
      <g>
        {[
          [120, 46, 6, "#6c4a8a"],
          [126.5, 49, 5, "#3a6a8a"],
          [132, 44, 7, "#b8323f"],
          [139.5, 48, 5, "#d6a33a"],
          [145, 50, 6, "#4f8a5a"],
        ].map(([x, y, w, c], i) => (
          <rect key={i} x={x as number} y={y as number} width={w as number} height={66 - (y as number)} fill={c as string} stroke="#2a1c10" strokeWidth="0.3" />
        ))}
      </g>
    ),
  },
  {
    id: "key",
    find: "key",
    x: 136,
    y: 43,
    art: (
      <g transform="rotate(-8 136 43)">
        <circle cx="132" cy="43" r="1.8" fill="none" stroke="#d4a62a" strokeWidth="1" />
        <path d="M133.8 43 H140 M138 43 V44.6 M139.6 43 V44.2" stroke="#d4a62a" strokeWidth="1" />
      </g>
    ),
  },
  {
    id: "frame-shelf",
    x: 164,
    y: 57,
    line: "A framed picture of a dog. Not our dog. We don't have a dog. Yet.",
    art: (
      <g>
        <rect x="156" y="48" width="16" height="18" fill="#c9a24a" />
        <rect x="158.5" y="50.5" width="11" height="13" fill="#f1e2c4" />
        <ellipse cx="164" cy="58" rx="3.5" ry="3" fill="#9a6a3a" />
        <circle cx="164" cy="54" r="2.4" fill="#9a6a3a" />
      </g>
    ),
  },
  {
    id: "tulips",
    x: 189,
    y: 54,
    line: "Tulips! Lovely. But not what's on the list.",
    art: (
      <g>
        <path d="M184 66 L185 58 L193 58 L194 66 Z" fill="#9fc3d1" />
        {[
          [186, 46, "#e86a8a"],
          [189, 43, "#f0b040"],
          [192, 47, "#e86a8a"],
        ].map(([x, y, c], i) => (
          <g key={i}>
            <path d={`M${x} ${y} L189 58`} stroke="#4f8a4f" strokeWidth="0.7" />
            <path d={`M${(x as number) - 2} ${y} L${(x as number) - 2} ${(y as number) - 3} L${x} ${(y as number) - 1.5} L${(x as number) + 2} ${(y as number) - 3} L${(x as number) + 2} ${y} C ${(x as number) + 2} ${(y as number) + 3} ${(x as number) - 2} ${(y as number) + 3} ${(x as number) - 2} ${y} Z`} fill={c as string} />
          </g>
        ))}
      </g>
    ),
  },
  {
    id: "jar",
    x: 212,
    y: 58,
    line: "A jar of paper hearts. I've been counting. It's a lot.",
    art: (
      <g>
        <rect x="205" y="51" width="14" height="15" rx="3" fill="#e9f3f6" opacity="0.85" stroke="#b9cfd6" strokeWidth="0.5" />
        <rect x="206" y="48.5" width="12" height="3" rx="1" fill="#c9a24a" />
        {[
          [209, 59],
          [214, 61],
          [211, 63.5],
          [215, 56],
        ].map(([x = 0, y = 0], i) => (
          <path key={i} d={heartPath(x, y, 4)} fill="#d8505f" />
        ))}
      </g>
    ),
  },
  {
    id: "clock-wall",
    x: 232,
    y: 52,
    line: "The clock says it's time to find the other things.",
    art: (
      <g>
        <circle cx="232" cy="54" r="7" fill="#fffaf0" stroke="#c9a24a" strokeWidth="1.4" />
        <path d="M232 54 V49.5 M232 54 L235 55.5" stroke="#3a2a18" strokeWidth="0.8" />
      </g>
    ),
  },

  // ── The photo garland on the wall.
  {
    id: "garland",
    x: 298,
    y: 46,
    free: true,
    line: "That's the string holding up the photos. Hold on, there's a photo of us up there somewhere.",
    art: <path d="M258 44 C 280 54 310 54 338 42" fill="none" stroke="#7a5a3a" strokeWidth="0.7" />,
  },
  {
    id: "photo-sunset",
    x: 270,
    y: 56,
    line: "A sunset. Gorgeous. Not us, though.",
    art: polaroid(
      264,
      49,
      <>
        <rect width="10" height="10" fill="#f2a065" />
        <circle cx="5" cy="6" r="2.5" fill="#ffe08a" />
        <rect y="7" width="10" height="3" fill="#7a5aa0" />
      </>,
      -6,
    ),
  },
  {
    id: "polaroid",
    find: "polaroid",
    x: 287,
    y: 60,
    art: polaroid(
      281,
      52,
      <>
        <rect width="10" height="10" fill="#a9d3e6" />
        <circle cx="3.6" cy="4.6" r="1.4" fill="#5a3a22" />
        <circle cx="6.6" cy="4.6" r="1.4" fill="#3a2a1a" />
        <path d="M1.8 10 V7 C 1.8 6 5.4 6 5.4 7 V10 M4.8 10 V7 C 4.8 6 8.4 6 8.4 7 V10" fill="#c45a6c" />
        <path d={heartPath(5, 2.4, 3)} fill="#d8505f" />
      </>,
      4,
    ),
  },
  {
    id: "photo-mountain",
    x: 304,
    y: 60,
    line: "Mountains. We should go. But not right now: we're looking for something.",
    art: polaroid(
      298,
      52,
      <>
        <rect width="10" height="10" fill="#cfe6f2" />
        <path d="M0 10 L3.5 4 L6 8 L7.5 5.5 L10 10 Z" fill="#6a8aa0" />
      </>,
      -3,
    ),
  },
  {
    id: "photo-cake",
    x: 322,
    y: 55,
    line: "A photo of a cake I ate. Romantic, in its own way.",
    art: polaroid(
      316,
      47,
      <>
        <rect width="10" height="10" fill="#f6e2ea" />
        <rect x="2" y="5" width="6" height="4" fill="#f2c0cc" />
        <rect x="4.6" y="2.6" width="0.8" height="2.4" fill="#f0a030" />
      </>,
      7,
    ),
  },

  // ── The mirror and the dresser.
  {
    id: "mirror",
    x: 348,
    y: 98,
    free: true,
    line: "The mirror. Whoever's looking into it is very, very cute.",
    art: (
      <g>
        <ellipse cx="348" cy="98" rx="24" ry="33" fill="#d4ae4e" />
        <ellipse cx="348" cy="98" rx="20" ry="29" fill="#dbe8ee" />
        <path d="M336 84 L344 74 M338 94 L352 78" stroke="#fff" strokeWidth="1.5" opacity="0.7" />
      </g>
    ),
  },
  {
    id: "dresser",
    x: 349,
    y: 174,
    free: true,
    line: "The dresser. Every drawer is full of my socks. Don't ask.",
    art: (
      <g>
        <rect x="304" y="138" width="92" height="6" rx="1.5" fill="#8a5a3c" />
        <rect x="308" y="144" width="84" height="62" fill="#a06a46" />
        {[164, 184].map((y) => (
          <path key={y} d={`M308 ${y} H392`} stroke="#7a4e32" strokeWidth="1" />
        ))}
        {[
          [330, 154],
          [370, 154],
          [330, 174],
          [370, 174],
          [330, 195],
          [370, 195],
        ].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="1.6" fill="#d4ae4e" />
        ))}
        <path d="M312 206 V212 M388 206 V212" stroke="#6a4028" strokeWidth="2.4" />
      </g>
    ),
  },
  {
    id: "lotion",
    x: 329,
    y: 130,
    line: "Hand lotion. Smells nice. It's not the perfume, though.",
    art: (
      <g>
        <rect x="325.5" y="124" width="7" height="14" rx="1.5" fill="#f4f0e4" stroke="#c9bfa8" strokeWidth="0.4" />
        <rect x="327.5" y="120" width="3" height="4" fill="#9fb0c0" />
      </g>
    ),
  },
  {
    id: "perfume",
    find: "perfume",
    x: 316,
    y: 131,
    art: (
      <g>
        <path d="M311 138 L311 130 C 311 127 321 127 321 130 L321 138 Z" fill="#e8b6c8" opacity="0.9" stroke="#b8798e" strokeWidth="0.4" />
        <rect x="314.5" y="124.5" width="3" height="3" fill="#d4ae4e" />
        <path d={heartPath(316, 133, 4)} fill="#fff" opacity="0.7" />
      </g>
    ),
  },
  {
    id: "lipstick",
    find: "lipstick",
    x: 339,
    y: 134,
    art: (
      <g>
        <rect x="337.6" y="133" width="2.8" height="5" fill="#d4ae4e" />
        <path d="M337.9 133 L337.9 130.4 L340.1 129.4 L340.1 133 Z" fill="#c0283c" />
      </g>
    ),
  },
  {
    id: "brush",
    x: 352,
    y: 136,
    line: "A hairbrush. It has seen things.",
    art: (
      <g>
        <ellipse cx="348" cy="136" rx="5" ry="2.4" fill="#7a4e32" />
        <rect x="352" y="135" width="9" height="2" rx="1" fill="#7a4e32" />
      </g>
    ),
  },
  {
    id: "earring",
    find: "earring",
    x: 370,
    y: 136,
    art: (
      <g>
        <ellipse cx="370" cy="137.4" rx="6" ry="1.6" fill="#e8dcc8" stroke="#c9bfa8" strokeWidth="0.4" />
        <circle cx="368.6" cy="136" r="0.9" fill="none" stroke="#d4ae4e" strokeWidth="0.5" />
        <circle cx="368.6" cy="137" r="0.7" fill="#9fd8f0" />
      </g>
    ),
  },
  {
    id: "blue-box",
    x: 385,
    y: 134,
    line: "A little blue box. It's full of hair ties. So many hair ties.",
    art: (
      <g>
        <rect x="380.5" y="131" width="9" height="7" rx="1" fill="#4a6a9a" />
        <rect x="380" y="130" width="10" height="2.4" rx="0.8" fill="#3a5a8a" />
      </g>
    ),
  },

  // ── Left nightstand, with the chocolates hidden underneath.
  {
    id: "chocolates",
    find: "chocolates",
    x: 60,
    y: 219,
    art: (
      <g>
        <path d={heartPath(60, 219, 14)} fill="#8a1c2c" />
        <path d="M54 215 L66 223 M66 215 L54 223" stroke="#d4ae4e" strokeWidth="0.8" />
      </g>
    ),
  },
  {
    id: "nightstand-left",
    x: 60,
    y: 186,
    free: true,
    line: "The nightstand. It's seen a lot of late-night snacks.",
    art: (
      <g>
        <rect x="32" y="166" width="56" height="5" rx="1" fill="#8a5a3c" />
        <rect x="35" y="171" width="50" height="36" fill="#a06a46" />
        <path d="M35 188 H85" stroke="#7a4e32" strokeWidth="1" />
        <circle cx="60" cy="180" r="1.5" fill="#d4ae4e" />
        <circle cx="60" cy="197" r="1.5" fill="#d4ae4e" />
        <path d="M38 207 V213 M82 207 V213" stroke="#6a4028" strokeWidth="2.4" />
      </g>
    ),
  },
  {
    id: "alarm",
    x: 42,
    y: 159,
    line: "The alarm clock. We don't talk about the alarm clock.",
    art: (
      <g>
        <circle cx="42" cy="159" r="6" fill="#d8505f" />
        <circle cx="42" cy="159" r="4.4" fill="#fffaf0" />
        <path d="M42 159 V156 M42 159 L44 160" stroke="#3a2a18" strokeWidth="0.6" />
        <circle cx="37.5" cy="153.5" r="2" fill="#d4ae4e" />
        <circle cx="46.5" cy="153.5" r="2" fill="#d4ae4e" />
      </g>
    ),
  },
  {
    id: "heart-mug",
    find: "heart-mug",
    x: 58,
    y: 161,
    art: (
      <g>
        <rect x="54" y="157" width="8" height="9" rx="1.2" fill="#fffaf0" stroke="#c9bfa8" strokeWidth="0.4" />
        <path d="M62 159 C 65 159 65 164 62 164" fill="none" stroke="#c9bfa8" strokeWidth="0.9" />
        <path d={heartPath(58, 161.6, 4)} fill="#d8505f" />
      </g>
    ),
  },
  {
    id: "plain-mug",
    x: 75,
    y: 161,
    line: "A mug. Just a mug. It has no heart. Literally.",
    art: (
      <g>
        <rect x="71" y="157" width="8" height="9" rx="1.2" fill="#fffaf0" stroke="#c9bfa8" strokeWidth="0.4" />
        <path d="M79 159 C 82 159 82 164 79 164" fill="none" stroke="#c9bfa8" strokeWidth="0.9" />
        <rect x="71" y="159.5" width="8" height="1.4" fill="#6a8aa0" />
      </g>
    ),
  },

  // ── The love letter, under the bed (the blanket covers half of it).
  {
    id: "love-letter",
    find: "love-letter",
    x: 228,
    y: 239,
    art: (
      <g transform="rotate(-8 228 239)">
        <rect x="220" y="234" width="17" height="11" fill="#fff6e6" stroke="#d9c7a8" strokeWidth="0.4" />
        <path d="M220 234 L228.5 240 L237 234" fill="none" stroke="#d9c7a8" strokeWidth="0.5" />
        <path d={heartPath(228.5, 240.3, 3.6)} fill="#c0283c" />
      </g>
    ),
  },

  // ── The bed.
  {
    id: "bed",
    x: 175,
    y: 190,
    free: true,
    line: "That's the bed. It's not lost. It's exactly where we left it.",
    art: (
      <g>
        <path d="M100 176 L100 124 C 100 108 120 104 140 110 C 160 98 190 98 210 110 C 230 104 250 108 250 124 L250 176 Z" fill="#b5566a" stroke="#8a3a4c" strokeWidth="1.2" />
        <path d={heartPath(175, 133, 26)} fill="#c96b7b" stroke="#8a3a4c" strokeWidth="0.8" />
        {[118, 140, 210, 232].map((x) => (
          <circle key={x} cx={x} cy="128" r="1.2" fill="#8a3a4c" />
        ))}
        <rect x="96" y="166" width="158" height="16" rx="3" fill="#fbf4ea" />
        <path
          d="M94 174 L256 174 L258 232 C 240 238 226 230 210 236 C 192 240 176 232 160 237 C 142 240 126 232 110 236 C 102 236 96 234 92 232 Z"
          fill="var(--cabinet-surface)"
          stroke="var(--trim)"
          strokeWidth="1"
        />
        <path d="M94 186 L257 186 M94 210 L258 210" stroke="var(--trim)" strokeWidth="0.6" strokeDasharray="3 3" opacity="0.7" />
        {[120, 160, 200, 240].map((x) => (
          <path key={x} d={heartPath(x, 198, 6)} fill="var(--trim-highlight)" opacity="0.55" />
        ))}
      </g>
    ),
  },
  {
    id: "pillow-left",
    x: 140,
    y: 162,
    free: true,
    line: "A pillow. Fluffed by me, personally.",
    art: <rect x="116" y="150" width="48" height="22" rx="9" fill="#fffaf2" stroke="#e2d4c0" strokeWidth="0.8" />,
  },
  {
    id: "pillow-right",
    x: 210,
    y: 162,
    free: true,
    line: "Another pillow. This one's yours. You always pick this one.",
    art: <rect x="186" y="150" width="48" height="22" rx="9" fill="#fffaf2" stroke="#e2d4c0" strokeWidth="0.8" />,
  },
  {
    id: "heart-pillow",
    x: 175,
    y: 166,
    line: "A heart-shaped pillow. Cute! But not on the list. Heart lost, ironically.",
    art: <path d={heartPath(175, 167, 20)} fill="#d8505f" stroke="#a83a48" strokeWidth="0.8" />,
  },
  {
    id: "bunny",
    x: 126,
    y: 157,
    line: "A bunny. Close. Wrong animal.",
    art: (
      <g>
        <ellipse cx="124" cy="146" rx="1.8" ry="5.5" fill="#f2eee8" stroke="#d6cfc4" strokeWidth="0.4" />
        <ellipse cx="128.5" cy="146" rx="1.8" ry="5.5" fill="#f2eee8" stroke="#d6cfc4" strokeWidth="0.4" />
        <circle cx="126.3" cy="154" r="4.4" fill="#f2eee8" stroke="#d6cfc4" strokeWidth="0.4" />
        <ellipse cx="126.3" cy="162" rx="5" ry="5" fill="#f2eee8" stroke="#d6cfc4" strokeWidth="0.4" />
        <circle cx="124.8" cy="153.4" r="0.6" fill="#3a2a1a" />
        <circle cx="127.8" cy="153.4" r="0.6" fill="#3a2a1a" />
      </g>
    ),
  },
  {
    id: "teddy",
    find: "teddy",
    x: 226,
    y: 160,
    art: (
      <g>
        <circle cx="222" cy="150.5" r="2" fill="#a4703e" />
        <circle cx="230" cy="150.5" r="2" fill="#a4703e" />
        <circle cx="226" cy="154" r="4.6" fill="#b5804a" />
        <ellipse cx="226" cy="163" rx="5.4" ry="5.6" fill="#b5804a" />
        <ellipse cx="226" cy="155.6" rx="1.8" ry="1.2" fill="#e2c49a" />
        <circle cx="224.4" cy="153" r="0.6" fill="#2a1a0a" />
        <circle cx="227.6" cy="153" r="0.6" fill="#2a1a0a" />
        <path d={heartPath(226, 163.5, 4)} fill="#d8505f" />
      </g>
    ),
  },
  {
    id: "headphones",
    find: "headphones",
    x: 250,
    y: 124,
    art: (
      <g>
        <path d="M244 128 C 244 116 256 116 256 128" fill="none" stroke="#3a3a46" strokeWidth="1.6" />
        <rect x="242" y="126" width="4" height="6" rx="1.5" fill="#d8505f" />
        <rect x="254" y="126" width="4" height="6" rx="1.5" fill="#d8505f" />
      </g>
    ),
  },
  {
    id: "cat",
    find: "cat",
    x: 118,
    y: 214,
    art: (
      <g>
        <ellipse cx="118" cy="215" rx="10" ry="5.2" fill="#6e6a6a" />
        <circle cx="110" cy="211.5" r="3.6" fill="#6e6a6a" />
        <path d="M107.6 208.6 L108 206 L110 208 M110.6 208 L112.6 206.2 L112.6 209" fill="#6e6a6a" />
        <path d="M108.6 211.6 Q 109.4 212.4 110.2 211.6 M111 211.6 Q 111.8 212.4 112.6 211.6" fill="none" stroke="#2a2626" strokeWidth="0.4" />
        <path d="M127 216 C 132 218 130 222 124 221" fill="none" stroke="#6e6a6a" strokeWidth="2" strokeLinecap="round" />
      </g>
    ),
  },

  // ── Right nightstand: a lamp, water, books, and the ring box hidden behind them.
  {
    id: "nightstand-right",
    x: 276,
    y: 186,
    free: true,
    line: "The other nightstand. Tidier. Mine, obviously.",
    art: (
      <g>
        <rect x="254" y="166" width="46" height="5" rx="1" fill="#8a5a3c" />
        <rect x="257" y="171" width="40" height="35" fill="#a06a46" />
        <path d="M257 188 H297" stroke="#7a4e32" strokeWidth="1" />
        <circle cx="277" cy="180" r="1.5" fill="#d4ae4e" />
        <path d="M260 206 V212 M294 206 V212" stroke="#6a4028" strokeWidth="2.4" />
      </g>
    ),
  },
  {
    id: "lamp",
    x: 266,
    y: 146,
    line: "The lamp. It's trying its best.",
    art: (
      <g>
        <ellipse cx="266" cy="138" rx="18" ry="16" fill="#ffe7a6" opacity="0.35" />
        <path d="M258 146 L262 130 L270 130 L274 146 Z" fill="#f6dcc4" stroke="#c9a88a" strokeWidth="0.5" />
        <path d="M266 146 V162 M261 166 H271" stroke="#b08a4a" strokeWidth="2" />
      </g>
    ),
  },
  {
    id: "ring-box",
    find: "ring-box",
    x: 286,
    y: 161,
    art: (
      <g>
        <rect x="282.5" y="158.5" width="7" height="7.5" rx="1" fill="#a3182c" />
        <path d="M282.5 161 H289.5" stroke="#d4ae4e" strokeWidth="0.5" />
      </g>
    ),
  },
  {
    id: "books-nightstand",
    x: 290,
    y: 162,
    line: "A stack of books I keep meaning to read. Something's hiding behind them, though.",
    art: (
      <g>
        <rect x="285" y="162" width="14" height="4" fill="#3a6a8a" />
        <rect x="286" y="158.6" width="12" height="3.4" fill="#d6a33a" />
      </g>
    ),
  },
  {
    id: "glass",
    x: 277,
    y: 160,
    line: "A glass of water. Stay hydrated, my love.",
    art: <path d="M274.5 155 L275.5 166 L279.5 166 L280.5 155 Z" fill="#cfe8f2" opacity="0.8" stroke="#a9c7d4" strokeWidth="0.4" />,
  },

  // ── The floor.
  {
    id: "envelope",
    x: 70,
    y: 250,
    line: "An envelope. It's the electricity bill. Not romantic at all.",
    art: (
      <g transform="rotate(12 70 250)">
        <rect x="62" y="245" width="17" height="11" fill="#fffaf0" stroke="#d9c7a8" strokeWidth="0.4" />
        <path d="M62 245 L70.5 251 L79 245" fill="none" stroke="#d9c7a8" strokeWidth="0.5" />
        <rect x="74" y="246.5" width="3" height="3" fill="#6a8aa0" />
      </g>
    ),
  },
  {
    id: "books-floor",
    x: 22,
    y: 240,
    line: "A pile of books on the floor. A classic decorating choice.",
    art: (
      <g>
        <rect x="10" y="244" width="26" height="6" fill="#6c4a8a" />
        <rect x="12" y="238" width="22" height="6" fill="#4f8a5a" />
        <rect x="11" y="233" width="24" height="5" fill="#b8323f" />
      </g>
    ),
  },
  {
    id: "gift",
    x: 104,
    y: 262,
    line: "A gift. For later. Hands off!",
    art: (
      <g>
        <rect x="96" y="256" width="16" height="13" fill="#3a6a5a" />
        <path d="M104 256 V269 M96 262 H112" stroke="#d4ae4e" strokeWidth="1.4" />
        <path d="M104 256 C 99 251 97 255 104 256 C 111 255 109 251 104 256" fill="none" stroke="#d4ae4e" strokeWidth="1" />
      </g>
    ),
  },
  {
    id: "slippers",
    x: 160,
    y: 284,
    line: "Fluffy slippers. Warm, soft, not on the list.",
    art: (
      <g>
        <ellipse cx="154" cy="284" rx="6" ry="3.4" fill="#f4c6cf" />
        <ellipse cx="167" cy="286" rx="6" ry="3.4" fill="#f4c6cf" />
        <circle cx="151" cy="283" r="1.6" fill="#fff" />
        <circle cx="164" cy="285" r="1.6" fill="#fff" />
      </g>
    ),
  },
  {
    id: "plain-sock",
    x: 92,
    y: 280,
    line: "A plain sock. No heart. Very sad.",
    art: <path d="M86 276 L94 276 L94 282 C 94 285 97 286 98 286 L98 289 L88 289 C 86 289 86 287 86 285 Z" fill="#e8e0d4" stroke="#c9bfa8" strokeWidth="0.4" />,
  },
  {
    id: "heart-sock",
    find: "heart-sock",
    x: 262,
    y: 270,
    art: (
      <g transform="rotate(-24 262 270)">
        <path d="M257 264 L265 264 L265 270 C 265 273 268 274 269 274 L269 277 L259 277 C 257 277 257 275 257 273 Z" fill="#e8e0d4" stroke="#c9bfa8" strokeWidth="0.4" />
        <path d={heartPath(261, 268, 3.4)} fill="#d8505f" />
      </g>
    ),
  },
  {
    id: "laundry",
    x: 320,
    y: 238,
    line: "A laundry pile. I'll get to it. Eventually. Spiritually.",
    art: (
      <g>
        <path d="M302 248 C 300 236 312 228 322 230 C 332 226 342 236 340 248 Z" fill="#9fb6d6" />
        <path d="M308 240 C 314 236 320 242 328 236 M312 246 C 318 242 326 246 334 242" fill="none" stroke="#7a94b8" strokeWidth="1" />
        <path d="M318 230 L326 222 L334 226" fill="#e8b0bc" />
      </g>
    ),
  },
  {
    id: "candles",
    x: 372,
    y: 226,
    line: "Candles. Romantic, but they're not what you're looking for.",
    art: (
      <g>
        {[
          [364, 222, 10],
          [372, 218, 14],
          [380, 224, 8],
        ].map(([x = 0, y = 0, h = 0], i) => (
          <g key={i}>
            <rect x={x - 2.6} y={y} width="5.2" height={h} fill="#fff6e6" stroke="#d9c7a8" strokeWidth="0.4" />
            <path d={`M${x} ${y - 1} C ${x - 1.6} ${y - 3} ${x} ${y - 5} ${x} ${y - 6} C ${x + 1} ${y - 4} ${x + 1.6} ${y - 3} ${x} ${y - 1} Z`} fill="#f0a030" />
          </g>
        ))}
      </g>
    ),
  },
];
