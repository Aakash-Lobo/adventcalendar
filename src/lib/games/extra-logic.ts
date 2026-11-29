/**
 * Pure rules for the six extra activities, kept apart from the components so
 * they can be unit tested. No timers, lives, or failure states.
 */
import { shuffle, type Rand } from "./logic";

// ───────── Loves me / loves me not ─────────

export type LovesMePhrase = "start" | "lovesMe" | "lovesMeNot" | "final";

/**
 * What the flower says after `picked` of `total` petals. Petals alternate,
 * and the last one always lands on the `final` "loves me", whatever the count.
 */
export function lovesMePhrase(picked: number, total: number): LovesMePhrase {
  if (picked <= 0) return "start";
  if (picked >= total) return "final";
  return picked % 2 === 1 ? "lovesMe" : "lovesMeNot";
}

/** Evenly spaced petal angles in degrees, starting at the top. */
export function petalAngles(total: number): number[] {
  return Array.from({ length: total }, (_, i) => (360 / total) * i);
}

// ───────── Photo memory ─────────

export type MemoryState = { up: number[]; matched: number[]; moves: number };
export type TurnResult = "ignored" | "first" | "match" | "miss";

export const memoryStart = (): MemoryState => ({ up: [], matched: [], moves: 0 });

/** Two cards per pair, shuffled. `deck[i]` is the pair shown by card i. */
export function pairDeck(pairs: number, rand: Rand = Math.random): number[] {
  return shuffle(
    Array.from({ length: pairs * 2 }, (_, i) => Math.floor(i / 2)),
    rand,
  );
}

/**
 * Turns card `index`. A miss leaves both cards up; the caller hides them
 * again with `hideMiss` after a short pause.
 */
export function turnCard(state: MemoryState, deck: readonly number[], index: number): { state: MemoryState; result: TurnResult } {
  const pair = deck[index];
  if (pair === undefined || state.up.length >= 2 || state.up.includes(index) || state.matched.includes(pair)) {
    return { state, result: "ignored" };
  }
  const up = [...state.up, index];
  if (up.length === 1) return { state: { ...state, up }, result: "first" };
  const moves = state.moves + 1;
  if (deck[up[0]!] === pair) return { state: { up: [], matched: [...state.matched, pair], moves }, result: "match" };
  return { state: { ...state, up, moves }, result: "miss" };
}

export const hideMiss = (state: MemoryState): MemoryState => ({ ...state, up: [] });

export const memoryDone = (state: MemoryState, pairs: number) => state.matched.length === pairs;

// ───────── Jigsaw ─────────

/** `slots[s]` is the piece in board space s (or null); `rot[p]` is piece p's quarter-turns. */
export type JigsawState = { slots: (number | null)[]; tray: number[]; rot: number[] };

export function scrambleJigsaw(count: number, rotate: boolean, rand: Rand = Math.random): JigsawState {
  const pieces = Array.from({ length: count }, (_, i) => i);
  return {
    slots: pieces.map(() => null),
    tray: shuffle(pieces, rand),
    rot: pieces.map(() => (rotate ? Math.floor(rand() * 4) : 0)),
  };
}

/**
 * Moves `piece` into board space `slot`. A piece already there swaps into the
 * moved piece's old space, or goes back to the tray if the moved piece came from it.
 */
export function placePiece(state: JigsawState, piece: number, slot: number): JigsawState {
  if (slot < 0 || slot >= state.slots.length) return state;
  const from = state.slots.indexOf(piece);
  if (from === slot) return state;
  const slots = [...state.slots];
  let tray = [...state.tray];
  const occupant = slots[slot] ?? null;
  if (from === -1) {
    const at = tray.indexOf(piece);
    if (at === -1) return state;
    tray.splice(at, 1);
    if (occupant !== null) tray = [...tray.slice(0, at), occupant, ...tray.slice(at)];
  } else {
    slots[from] = occupant;
  }
  slots[slot] = piece;
  return { ...state, slots, tray };
}

/** Puts a board piece back in the tray. */
export function returnToTray(state: JigsawState, piece: number): JigsawState {
  const from = state.slots.indexOf(piece);
  if (from === -1) return state;
  const slots = [...state.slots];
  slots[from] = null;
  return { ...state, slots, tray: [...state.tray, piece] };
}

export function rotatePiece(state: JigsawState, piece: number): JigsawState {
  const rot = [...state.rot];
  rot[piece] = ((rot[piece] ?? 0) + 1) % 4;
  return { ...state, rot };
}

/** Pieces sitting in their own space, the right way up. */
export const piecesInPlace = (state: JigsawState) => state.slots.filter((p, s) => p === s && state.rot[s] === 0).length;

export const jigsawSolved = (state: JigsawState) => piecesInPlace(state) === state.slots.length;

/**
 * Where piece `piece` sits in the photo, in piece-sized units: the photo
 * (width / height = `aspect`) covers a cols × rows board of square pieces,
 * centred and cropped like `object-fit: cover`.
 */
export function pieceCrop(piece: number, cols: number, rows: number, aspect = cols / rows) {
  const tooWide = aspect > cols / rows;
  const w = tooWide ? rows * aspect : cols;
  const h = tooWide ? rows : cols / aspect;
  return {
    w,
    h,
    x: (piece % cols) + (w - cols) / 2,
    y: Math.floor(piece / cols) + (h - rows) / 2,
  };
}

// ───────── Love calculator ─────────

/** The gauge spans −90° (0) to +90° (100); scores above 100 push past the end, up to +118°. */
export function needleAngle(score: number): number {
  const s = Number.isFinite(score) ? Math.max(0, score) : 0;
  if (s <= 100) return -90 + (s / 100) * 180;
  return Math.min(118, 90 + ((s - 100) / 100) * 28 + 8);
}

export const scaleBroken = (score: number) => score > 100;

// ───────── Letter ─────────

/** Paragraphs split on blank lines; a single line break inside one is just a space (YAML line wrapping). */
export function paragraphs(body: string): string[] {
  return body
    .replace(/\r\n?/g, "\n")
    .split(/\n\s*\n/)
    .map((p) => p.trim().replace(/\s*\n\s*/g, " "))
    .filter(Boolean);
}

// ───────── Cassette ─────────

/**
 * Reel sizes (as a fraction of the largest) for playback progress 0–1. Tape
 * area moves from the left reel to the right, so radii follow a square root.
 */
export function reelRadii(progress: number, hub = 0.38): { left: number; right: number } {
  const p = Number.isFinite(progress) ? Math.min(1, Math.max(0, progress)) : 0;
  const r = (amount: number) => Math.sqrt(hub * hub + (1 - hub * hub) * amount);
  return { left: r(1 - p), right: r(p) };
}

/** 75 → "1:15". */
export function formatTime(seconds: number): string {
  const s = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0;
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
