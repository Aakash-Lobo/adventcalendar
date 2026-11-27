/**
 * Pure rules for the six mini games, kept apart from the components so they
 * can be unit tested. Nothing here has timers, lives, or failure states.
 */

export type Rand = () => number;

/** Fisher–Yates shuffle (returns a new array). */
export function shuffle<T>(items: readonly T[], rand: Rand = Math.random): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

/** A shuffle that never leaves the items in their original order (when that is possible). */
export function shuffleAway<T>(items: readonly T[], same: (a: T[], b: readonly T[]) => boolean, rand: Rand = Math.random): T[] {
  for (let tries = 0; tries < 20; tries++) {
    const out = shuffle(items, rand);
    if (!same(out, items)) return out;
  }
  // Every arrangement looks the same (e.g. all-identical words): rotate by one.
  return [...items.slice(1), items[0]!];
}

// ───────── Memory matching ─────────

export type MemoryCard = { id: number; pair: number };

/** Two cards per pair, shuffled. */
export function memoryDeck(pairs: number, rand: Rand = Math.random): MemoryCard[] {
  const cards = Array.from({ length: pairs * 2 }, (_, i) => ({ id: i, pair: Math.floor(i / 2) }));
  return shuffle(cards, rand);
}

// ───────── Word puzzle ─────────

export function phraseWords(phrase: string): string[] {
  return phrase.split(/\s+/).filter(Boolean);
}

const norm = (w: string) => w.toLocaleLowerCase();

/** Compares words, not tile identities, so repeated words may go in either slot. */
export function sameWords(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((w, i) => norm(w) === norm(b[i]!));
}

/** Number of leading words already in the right place. */
export function correctPrefix(placed: readonly string[], answer: readonly string[]): number {
  let n = 0;
  while (n < placed.length && n < answer.length && norm(placed[n]!) === norm(answer[n]!)) n++;
  return n;
}

// ───────── Picture puzzle (3×3 swap) ─────────

/** `order[slot]` is the tile shown in that slot; solved when order[i] === i. */
export const isSolved = (order: readonly number[]) => order.every((t, i) => t === i);

export function scrambledTiles(count: number, rand: Rand = Math.random): number[] {
  const solved = Array.from({ length: count }, (_, i) => i);
  return shuffleAway(solved, (a) => isSolved(a), rand);
}

export function swapTiles(order: readonly number[], a: number, b: number): number[] {
  const out = [...order];
  [out[a], out[b]] = [out[b]!, out[a]!];
  return out;
}

/** One helpful swap: put the first misplaced tile into its home slot. Null when solved. */
export function hintSwap(order: readonly number[]): [number, number] | null {
  const slot = order.findIndex((t, i) => t !== i);
  if (slot === -1) return null;
  return [slot, order.indexOf(slot)];
}

// ───────── Decorate the tree ─────────

export const TREE_ORNAMENTS = 5;

/**
 * The tree's decoratable outline, in fractions of the tree area: a tall
 * triangle above the trunk. Any five ornaments inside it complete the game.
 */
export function onTree(x: number, y: number): boolean {
  const top = 0.14;
  const bottom = 0.86;
  if (y < top || y > bottom) return false;
  const half = ((y - top) / (bottom - top)) * 0.42 + 0.02;
  return Math.abs(x - 0.5) <= half;
}

/** Keyboard placement spots, all on the tree. */
export const TREE_SPOTS: readonly { x: number; y: number }[] = [
  { x: 0.5, y: 0.26 },
  { x: 0.42, y: 0.37 },
  { x: 0.58, y: 0.37 },
  { x: 0.36, y: 0.49 },
  { x: 0.5, y: 0.47 },
  { x: 0.64, y: 0.49 },
  { x: 0.3, y: 0.61 },
  { x: 0.44, y: 0.59 },
  { x: 0.58, y: 0.6 },
  { x: 0.7, y: 0.62 },
  { x: 0.24, y: 0.76 },
  { x: 0.38, y: 0.73 },
  { x: 0.52, y: 0.75 },
  { x: 0.66, y: 0.73 },
  { x: 0.78, y: 0.77 },
];

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
export const roundPos = (n: number) => Math.round(clamp01(n) * 1000) / 1000;
