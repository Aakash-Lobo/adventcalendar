import { describe, expect, it } from "vitest";
import { seeded } from "@/app/scene/heart";
import {
  pairDeck,
  formatTime,
  hideMiss,
  jigsawSolved,
  lovesMePhrase,
  memoryDone,
  memoryStart,
  needleAngle,
  paragraphs,
  petalAngles,
  pieceCrop,
  piecesInPlace,
  placePiece,
  reelRadii,
  returnToTray,
  rotatePiece,
  scaleBroken,
  scrambleJigsaw,
  turnCard,
  type JigsawState,
} from "@/lib/games/extra-logic";

describe("loves me / loves me not", () => {
  it("alternates, and the last petal always lands on the final 'loves me'", () => {
    for (let total = 5; total <= 15; total++) {
      expect(lovesMePhrase(0, total)).toBe("start");
      expect(lovesMePhrase(total, total)).toBe("final");
      for (let k = 1; k < total; k++) expect(lovesMePhrase(k, total)).toBe(k % 2 ? "lovesMe" : "lovesMeNot");
    }
  });

  it("spaces petals evenly", () => {
    expect(petalAngles(4)).toEqual([0, 90, 180, 270]);
  });
});

describe("photo memory", () => {
  it("deals two cards per pair", () => {
    const deck = pairDeck(6, seeded(3));
    expect(deck).toHaveLength(12);
    for (let p = 0; p < 6; p++) expect(deck.filter((x) => x === p)).toHaveLength(2);
  });

  it("matches, misses, ignores, and counts turns", () => {
    const deck = [0, 1, 0, 1];
    let s = memoryStart();
    let r = turnCard(s, deck, 0);
    expect(r.result).toBe("first");
    expect(turnCard(r.state, deck, 0).result).toBe("ignored");
    r = turnCard(r.state, deck, 1);
    expect(r.result).toBe("miss");
    expect(r.state.moves).toBe(1);
    expect(turnCard(r.state, deck, 2).result).toBe("ignored"); // two already up
    s = hideMiss(r.state);
    r = turnCard(turnCard(s, deck, 0).state, deck, 2);
    expect(r.result).toBe("match");
    expect(r.state.matched).toEqual([0]);
    expect(turnCard(r.state, deck, 0).result).toBe("ignored"); // matched
    r = turnCard(turnCard(r.state, deck, 1).state, deck, 3);
    expect(memoryDone(r.state, 2)).toBe(true);
    expect(r.state.moves).toBe(3);
  });
});

describe("jigsaw", () => {
  it("starts unsolved with every piece in the tray", () => {
    for (let seed = 0; seed < 50; seed++) {
      const s = scrambleJigsaw(12, true, seeded(seed));
      expect(jigsawSolved(s)).toBe(false);
      expect([...s.tray].sort((a, b) => a - b)).toEqual([...Array(12).keys()]);
      expect(s.rot.every((r) => r >= 0 && r < 4)).toBe(true);
    }
    expect(scrambleJigsaw(4, false, seeded(1)).rot).toEqual([0, 0, 0, 0]);
  });

  it("places, swaps, returns occupants to the tray, and solves", () => {
    let s: JigsawState = { slots: [null, null], tray: [1, 0], rot: [0, 1] };
    s = placePiece(s, 1, 0);
    expect(s).toMatchObject({ slots: [1, null], tray: [0] });
    s = placePiece(s, 0, 0); // tray piece onto an occupied space: occupant returns to the tray
    expect(s).toMatchObject({ slots: [0, null], tray: [1] });
    s = placePiece(s, 1, 1);
    s = placePiece(s, 0, 1); // board piece onto a board piece: they swap
    expect(s.slots).toEqual([1, 0]);
    s = placePiece(placePiece(s, 0, 0), 1, 1);
    expect(s.slots).toEqual([0, 1]);
    expect(piecesInPlace(s)).toBe(1); // piece 1 is still turned
    expect(jigsawSolved(s)).toBe(false);
    s = rotatePiece(rotatePiece(rotatePiece(s, 1), 1), 1);
    expect(jigsawSolved(s)).toBe(true);
    s = returnToTray(s, 1);
    expect(s).toMatchObject({ slots: [0, null], tray: [1] });
  });

  it("ignores impossible moves", () => {
    const s: JigsawState = { slots: [null], tray: [0], rot: [0] };
    expect(placePiece(s, 0, 5)).toBe(s);
    expect(placePiece(s, 3, 0)).toBe(s);
  });

  it("crops the photo like object-fit: cover", () => {
    // A photo with the board's own shape fits exactly.
    expect(pieceCrop(0, 3, 4)).toEqual({ w: 3, h: 4, x: 0, y: 0 });
    expect(pieceCrop(11, 3, 4)).toEqual({ w: 3, h: 4, x: 2, y: 3 });
    // A wide 3:2 photo on a 3×3 board: 4.5 pieces wide, centred.
    expect(pieceCrop(0, 3, 3, 1.5)).toEqual({ w: 4.5, h: 3, x: 0.75, y: 0 });
    // A tall 1:2 photo on a 2×2 board: 4 pieces high, centred.
    expect(pieceCrop(3, 2, 2, 0.5)).toEqual({ w: 2, h: 4, x: 1, y: 2 });
  });
});

describe("love calculator", () => {
  it("maps 0–100 across the gauge and overshoots, clamped, above 100", () => {
    expect(needleAngle(0)).toBe(-90);
    expect(needleAngle(50)).toBe(0);
    expect(needleAngle(100)).toBe(90);
    expect(needleAngle(101)).toBeGreaterThan(90);
    expect(needleAngle(999)).toBe(118);
    expect(needleAngle(Number.NaN)).toBe(-90);
    expect(scaleBroken(100)).toBe(false);
    expect(scaleBroken(101)).toBe(true);
  });
});

describe("letter", () => {
  it("splits paragraphs on blank lines and joins wrapped lines", () => {
    expect(paragraphs("Dear you,\r\n\r\nLine one\n  line two\n  \n\nBye")).toEqual(["Dear you,", "Line one line two", "Bye"]);
  });
});

describe("cassette", () => {
  it("moves tape from the left reel to the right", () => {
    const start = reelRadii(0);
    const end = reelRadii(1);
    expect(start.left).toBeCloseTo(1);
    expect(start.right).toBeCloseTo(0.38);
    expect(end.left).toBeCloseTo(0.38);
    expect(end.right).toBeCloseTo(1);
    const mid = reelRadii(0.5);
    expect(mid.left).toBeCloseTo(mid.right);
    expect(reelRadii(Number.NaN)).toEqual(start);
    expect(reelRadii(7)).toEqual(end);
  });

  it("formats times", () => {
    expect(formatTime(75)).toBe("1:15");
    expect(formatTime(Number.POSITIVE_INFINITY)).toBe("0:00");
  });
});
