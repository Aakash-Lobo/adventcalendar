import { describe, expect, it } from "vitest";
import { gameConfigSchema, treeDecorationSchema } from "@/lib/contracts/games";
import {
  correctPrefix,
  hintSwap,
  isSolved,
  memoryDeck,
  onTree,
  phraseWords,
  sameWords,
  scrambledTiles,
  shuffle,
  swapTiles,
  TREE_ORNAMENTS,
  TREE_SPOTS,
} from "@/lib/games/logic";
import { seeded } from "@/app/scene/heart";

describe("memory matching", () => {
  it("deals exactly two cards per pair", () => {
    const deck = memoryDeck(4, seeded(1));
    expect(deck).toHaveLength(8);
    for (let p = 0; p < 4; p++) expect(deck.filter((c) => c.pair === p)).toHaveLength(2);
    expect(new Set(deck.map((c) => c.id)).size).toBe(8);
  });
});

describe("word puzzle", () => {
  const words = phraseWords("  merry   little  merry christmas ");

  it("splits on any whitespace", () => {
    expect(words).toEqual(["merry", "little", "merry", "christmas"]);
  });

  it("compares words case-insensitively, so repeated words fit either slot", () => {
    expect(sameWords(["Merry", "little", "MERRY", "christmas"], words)).toBe(true);
    expect(sameWords(["little", "merry", "merry", "christmas"], words)).toBe(false);
    expect(sameWords(["merry", "little"], words)).toBe(false);
  });

  it("counts the correct leading words for hints", () => {
    expect(correctPrefix([], words)).toBe(0);
    expect(correctPrefix(["merry", "little", "christmas"], words)).toBe(2);
    expect(correctPrefix(words, words)).toBe(4);
  });
});

describe("picture puzzle (3×3 swap)", () => {
  it("never starts solved", () => {
    for (let seed = 0; seed < 200; seed++) expect(isSolved(scrambledTiles(9, seeded(seed)))).toBe(false);
  });

  it("is always solvable: following hint swaps solves any scramble in at most 8 moves", () => {
    for (let seed = 0; seed < 200; seed++) {
      let order = scrambledTiles(9, seeded(seed));
      let moves = 0;
      for (let swap = hintSwap(order); swap; swap = hintSwap(order)) {
        order = swapTiles(order, swap[0], swap[1]);
        moves++;
      }
      expect(isSolved(order)).toBe(true);
      expect(moves).toBeLessThanOrEqual(8);
    }
  });

  it("each hint puts one more tile home", () => {
    const order = [1, 0, 2, 3, 4, 5, 6, 8, 7];
    const [a, b] = hintSwap(order)!;
    const next = swapTiles(order, a, b);
    expect(next.filter((t, i) => t === i).length).toBeGreaterThan(order.filter((t, i) => t === i).length);
    expect(hintSwap([0, 1, 2, 3, 4, 5, 6, 7, 8])).toBeNull();
  });

  it("swapping keeps every tile exactly once", () => {
    const next = swapTiles([0, 1, 2, 3, 4, 5, 6, 7, 8], 0, 8);
    expect(next).toEqual([8, 1, 2, 3, 4, 5, 6, 7, 0]);
    expect([...next].sort()).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8]);
  });
});

describe("decorate the tree", () => {
  it("accepts points on the tree and rejects the sky and the trunk", () => {
    expect(onTree(0.5, 0.5)).toBe(true);
    expect(onTree(0.2, 0.8)).toBe(true);
    expect(onTree(0.05, 0.2)).toBe(false);
    expect(onTree(0.5, 0.05)).toBe(false);
    expect(onTree(0.5, 0.95)).toBe(false);
  });

  it("offers keyboard spots that are all on the tree, enough for five ornaments", () => {
    expect(TREE_SPOTS.length).toBeGreaterThanOrEqual(TREE_ORNAMENTS);
    for (const s of TREE_SPOTS) expect(onTree(s.x, s.y)).toBe(true);
  });

  it("any five on-tree positions form a valid saved decoration", () => {
    const rand = seeded(5);
    const ornaments = [];
    while (ornaments.length < 5) {
      const p = { x: rand(), y: rand() };
      if (onTree(p.x, p.y)) ornaments.push(p);
    }
    expect(treeDecorationSchema.safeParse({ ornaments }).success).toBe(true);
    expect(treeDecorationSchema.safeParse({ ornaments: ornaments.slice(0, 4) }).success).toBe(false);
  });
});

describe("shuffle", () => {
  it("is a permutation", () => {
    const out = shuffle([1, 2, 3, 4, 5], seeded(3));
    expect([...out].sort()).toEqual([1, 2, 3, 4, 5]);
  });
});

describe("game content contract", () => {
  it("defaults the picture puzzle to an included illustration when no photo is given", () => {
    const parsed = gameConfigSchema.parse({ type: "picture" });
    expect(parsed).toMatchObject({ type: "picture", illustration: "heart-tree" });
  });

  it("trivia is skippable unless skippable: false", () => {
    const questions = [1, 2, 3].map((n) => ({ question: `Q${n}`, options: ["a", "b"], answer: 0 }));
    expect(gameConfigSchema.parse({ type: "trivia", questions })).toMatchObject({ skippable: true });
    expect(gameConfigSchema.parse({ type: "trivia", questions, skippable: false })).toMatchObject({ skippable: false });
  });

  it("rejects incomplete game content", () => {
    expect(gameConfigSchema.safeParse({ type: "memory", cards: [{ illustration: "bell" }] }).success).toBe(false);
    expect(gameConfigSchema.safeParse({ type: "word", phrase: "too short" }).success).toBe(false);
    expect(
      gameConfigSchema.safeParse({
        type: "trivia",
        questions: [{ question: "Q", options: ["a", "b"], answer: 2 }],
      }).success,
    ).toBe(false);
  });
});
