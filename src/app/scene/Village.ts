import { seeded } from "./heart";

/**
 * Deterministic geometry for the blue-hour village (viewBox 1600 × 900).
 * Generated once at module load, identical on server and client.
 */

export type Win = { x: number; y: number; w: number; h: number; lit: boolean; flicker: boolean };
export type House = { body: string; snow: string; fill: string };

export type Village = {
  farHouses: House[];
  nearHouses: House[];
  windows: Win[];
  /** 24 windows that stay dark until that many days are opened. */
  progressWindows: Win[];
  pines: { d: string; snow: string; fill: string }[];
  stars: { x: number; y: number; r: number; o: number }[];
  bokeh: { x: number; y: number; r: number; o: number; d: number; warm: boolean }[];
  lamps: { x: number; y: number }[];
};

function house(x: number, base: number, w: number, h: number, roofH: number, spire = false) {
  const top = base - h;
  const peak = top - roofH;
  const body = spire
    ? `M${x} ${base} V${top} L${x + w / 2 - 6} ${top - 20} V${peak} L${x + w / 2} ${peak - 70} L${x + w / 2 + 6} ${peak} V${top - 20} L${x + w} ${top} V${base} Z`
    : `M${x} ${base} V${top} L${x + w / 2} ${peak} L${x + w} ${top} V${base} Z`;
  const snow = spire
    ? `M${x - 2} ${top + 1} L${x + w / 2 - 6} ${top - 19} L${x + w / 2 - 6} ${top - 14} L${x + 2} ${top + 5} Z`
    : `M${x - 4} ${top + 2} L${x + w / 2} ${peak - 1} L${x + w + 4} ${top + 2} L${x + w} ${top + 7} L${x + w / 2} ${peak + 6} L${x} ${top + 7} Z`;
  return { body, snow, top };
}

function build(): Village {
  const rand = seeded(1224);
  const farHouses: House[] = [];
  const nearHouses: House[] = [];
  const windows: Win[] = [];
  const candidates: Win[] = [];

  // Far row: small, dim, on the hillside.
  for (let x = -20; x < 1620; ) {
    const w = 44 + rand() * 50;
    const h = 40 + rand() * 60;
    const spire = Math.abs(x - 1040) < 30;
    const { body, snow, top } = house(x, 612, w, spire ? 120 : h, 18 + rand() * 22, spire);
    farHouses.push({ body, snow, fill: "#1a2742" });
    for (let k = 0; k < 2; k++) {
      if (rand() < 0.6) {
        windows.push({ x: x + 8 + k * (w / 2 - 4), y: top + 14 + rand() * 12, w: 6, h: 8, lit: true, flicker: false });
      }
    }
    x += w + 4 + rand() * 18;
  }

  // Near row: taller townhouses, the windows that matter.
  for (let x = -40; x < 1640; ) {
    const w = 70 + rand() * 70;
    const h = 90 + rand() * 110;
    const { body, snow, top } = house(x, 672, w, h, 26 + rand() * 30);
    nearHouses.push({ body, snow, fill: rand() < 0.5 ? "#14203a" : "#182640" });
    const cols = Math.max(2, Math.floor(w / 30));
    const rows = Math.max(2, Math.floor(h / 42));
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const win: Win = {
          x: x + 10 + c * ((w - 20) / cols) + 3,
          y: top + 16 + r * 40,
          w: 12,
          h: 18,
          lit: false,
          flicker: false,
        };
        const roll = rand();
        if (roll < 0.42) windows.push({ ...win, lit: true, flicker: rand() < 0.16 });
        else candidates.push(win);
      }
    }
    x += w + 6 + rand() * 22;
  }

  // Spread the 24 progress windows across the visible middle of the scene.
  const middle = candidates.filter((w) => w.x > 380 && w.x < 1220).sort((a, b) => a.x - b.x);
  const step = middle.length / 24;
  const progressWindows = Array.from({ length: 24 }, (_, i) => middle[Math.floor(i * step)]!);
  const chosen = new Set(progressWindows);
  // Interleave so the lights come on scattered, not left to right.
  const order = [11, 4, 17, 8, 21, 1, 14, 6, 19, 2, 23, 9, 15, 0, 12, 20, 5, 16, 3, 22, 10, 18, 7, 13];
  const ordered = order.map((i) => progressWindows[i]!);
  for (const c of candidates) if (!chosen.has(c)) windows.push(c);

  const pines = Array.from({ length: 30 }, () => {
    const x = rand() * 1640 - 20;
    const h = 60 + rand() * 90;
    const w = h * 0.42;
    const base = 676 + rand() * 30;
    return {
      d: `M${x} ${base - h} L${x + w / 2} ${base} L${x - w / 2} ${base} Z`,
      snow: `M${x} ${base - h} L${x + w * 0.16} ${base - h * 0.62} L${x - w * 0.16} ${base - h * 0.62} Z`,
      fill: rand() < 0.5 ? "#0e1a2c" : "#112036",
    };
  });

  const stars = Array.from({ length: 120 }, () => ({
    x: rand() * 1600,
    y: rand() * 460,
    r: 0.6 + rand() * 1.3,
    o: 0.3 + rand() * 0.6,
  }));

  const bokeh = Array.from({ length: 22 }, () => ({
    x: rand() * 100,
    y: 6 + rand() * 58,
    r: 18 + rand() * 70,
    o: 0.12 + rand() * 0.3,
    d: 28 + rand() * 30,
    warm: rand() < 0.8,
  }));

  const lamps = [180, 430, 700, 980, 1250, 1460].map((x) => ({ x, y: 640 + rand() * 20 }));

  return { farHouses, nearHouses, windows, progressWindows: ordered, pines, stars, bokeh, lamps };
}

export const VILLAGE = build();
