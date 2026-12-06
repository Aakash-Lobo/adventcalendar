import { z } from "zod";
import { layoutCrossword } from "@/lib/games/extra-logic-more";
import { photoFileSchema } from "./media-files";

/**
 * The ten later extra games: field rules and default wording. extra-games.ts
 * composes these into full schemas (adding `type`, `title`, `intro`, `text`).
 */

export const MORE_TEXT = {
  spinWheelIntro: "Spin the wheel. It is completely, totally random.",
  wheelSpin: "Spin",
  wheelSpinning: "Spinning…",
  wheelLeft: "{left} left on the wheel",
  wheelLanded: "It landed on: {label}",

  loveQuizIntro: "A few very important questions. Answer honestly.",
  quizProgress: "Question {n} of {total}",
  quizYes: "Yes",
  quizNo: "No",
  quizNext: "Next question",
  quizTryAgain: "Hmm, try again.",
  quizNoNope: "That button seems to be broken.",

  newspaperIntro: "Hot off the press.",
  newsOpenInsert: "Open the stop-press note",
  newsCloseInsert: "Fold the note away",
  newsPhoto: "Photo",

  escapeRoomIntro: "Search the room. Each thing you solve gives you part of the door code.",
  escapeAnswer: "Your answer",
  escapeCheck: "Check",
  escapeClue: "Clue",
  escapeNotQuite: "Not quite. Try again.",
  escapeSolved: "Solved! You found: {reward}",
  escapeFound: "{found} of {total} found",
  escapeBack: "Back to the room",
  escapeDoor: "The door",
  escapeDoorPrompt: "The door is locked. It wants a code.",
  escapeCode: "Door code",
  escapeOpen: "Open the door",

  tarotIntro: "Draw the cards. The cards are never wrong.",
  tarotDeck: "The deck",
  tarotDraw: "Draw card {n}",
  tarotDrawn: "{drawn} of {total} cards drawn",

  bouquetIntro: "Every flower here means something. Tap one.",
  bouquetRead: "{read} of {total} flowers read",
  bouquetFlower: "{flower}: read its tag",
  bouquetMeans: "Means",
  bouquetClose: "Close",

  crosswordIntro: "Fill the grid. The answers, in order, make a sentence.",
  crossAcross: "Across",
  crossDown: "Down",
  crossCheck: "Check",
  crossHint: "Fill a letter",
  crossProgress: "{done} of {total} words",
  crossCell: "Row {row}, column {col}",
  crossSentence: "The sentence so far",

  fortuneIntro: "Take a cookie. Then take another.",
  fortuneCookie: "Crack a cookie",
  fortuneLeft: "{left} cookies left",
  fortuneLucky: "Lucky numbers: {numbers}",

  whackIntro: "Bop every face that pops up. Gently.",
  whackStart: "Start",
  whackProgress: "{hit} of {total} found",
  whackHole: "Hole {n}",
  whackPhoto: "Bop {alt}",
  whackFound: "Messages found",

  vaultIntro: "Answer every question to open the vault.",
  vaultLayer: "Lock {n} of {total}",
  vaultPassword: "Final lock: the password",
  vaultAnswer: "Your answer",
  vaultUnlock: "Unlock",
  vaultClue: "Clue",
  vaultNotQuite: "Not quite. Try again.",
} as const;

const line = z.string().trim().min(1);
const answers = z.array(line).min(1, "Give at least one accepted answer").max(8);

// ───────── Spin the wheel ─────────

export const spinWheelFields = {
  slices: z
    .array(
      z.strictObject({
        label: line.max(24, "Keep slice labels under 24 characters"),
        result: line.max(400),
      }),
    )
    .min(3, "Use at least 3 slices")
    .max(10, "Use at most 10 slices"),
  /** Extra labels that fill the wheel but never win. */
  decoys: z.array(line.max(24, "Keep decoy labels under 24 characters")).max(6, "Use at most 6 decoys").default([]),
};

// ───────── Love quiz ─────────

export const QUIZ_NO_MODES = ["run", "plead", "shrink", "same"] as const;

const choiceQuestion = z
  .strictObject({
    kind: z.literal("choice"),
    question: line,
    options: z
      .array(z.strictObject({ label: line.max(60), reply: line.optional() }))
      .min(2, "Give at least 2 options")
      .max(4, "Give at most 4 options"),
    correct: z.int().min(0).optional(),
  })
  .refine((q) => q.correct === undefined || q.correct < q.options.length, {
    message: "`correct` must be the number of an option, counting from 0",
    path: ["correct"],
  });

const yesNoQuestion = z.strictObject({
  kind: z.literal("yes-no"),
  question: line,
  no: z.enum(QUIZ_NO_MODES).default("run"),
  pleas: z
    .array(line.max(40))
    .min(1)
    .max(8)
    .default(["Are you sure?", "Really sure?", "Think again!", "Last chance…", "Fine. Yes then."]),
  yesReply: line.optional(),
});

export const loveQuizFields = {
  questions: z
    .array(z.discriminatedUnion("kind", [choiceQuestion, yesNoQuestion]))
    .min(3, "Ask at least 3 questions")
    .max(12, "Ask at most 12 questions"),
  final: z.strictObject({ title: line, message: line.max(2000) }),
};

// ───────── Newspaper ─────────

export const newspaperFields = {
  masthead: line.max(40).default("The Daily Mistletoe"),
  edition: line.max(40).default("Special Christmas edition"),
  price: line.max(20).default("Priceless"),
  date: line.max(40).optional(),
  headline: line.max(80),
  subhead: line.max(160).optional(),
  articles: z
    .array(z.strictObject({ headline: line.max(80), body: line.max(1500) }))
    .min(1, "Write at least 1 article")
    .max(3, "Write at most 3 articles"),
  photo: z
    .strictObject({
      file: photoFileSchema,
      alt: z.string().trim().min(1, "Describe the photo for screen readers"),
      caption: line.max(120).optional(),
    })
    .optional(),
  stopPress: z.strictObject({
    title: line.max(40).default("Stop press"),
    message: line.max(1500),
  }),
};

// ───────── Escape room ─────────

export const ROOM_OBJECTS = ["tree", "fireplace", "gift", "clock", "stocking", "window", "bookshelf"] as const;
export type RoomObject = (typeof ROOM_OBJECTS)[number];

/** How each room object is named to screen readers and in its riddle panel. */
export const ROOM_OBJECT_NAMES: Record<RoomObject, string> = {
  tree: "The Christmas tree",
  fireplace: "The fireplace",
  gift: "The gift",
  clock: "The clock",
  stocking: "The stocking",
  window: "The window",
  bookshelf: "The bookshelf",
};

export const escapeRoomFields = {
  locks: z
    .array(
      z.strictObject({
        object: z.enum(ROOM_OBJECTS),
        prompt: line.max(400),
        answers,
        clue: line.max(200),
        reward: z.string().regex(/^[A-Za-z0-9]$/, "The reward is one letter or digit"),
      }),
    )
    .min(2, "Use at least 2 locks")
    .max(6, "Use at most 6 locks")
    .refine((locks) => new Set(locks.map((l) => l.object)).size === locks.length, "Each object may be used only once"),
  door: z.strictObject({
    title: line.max(60).optional(),
    message: line.max(2000),
  }),
};

// ───────── Tarot ─────────

export const TAROT_SYMBOLS = ["heart", "moon", "sun", "star", "key", "dove", "candle", "rose", "ring", "snowflake"] as const;

export const tarotFields = {
  reader: line.max(30).default("Madame Mistletoe"),
  greeting: line.max(300).default("Sit, sit. The candle is lit and the cards are restless. Draw when you are ready."),
  cards: z
    .array(
      z.strictObject({
        position: line.max(16),
        name: line.max(28),
        symbol: z.enum(TAROT_SYMBOLS),
        reading: line.max(600),
      }),
    )
    .min(1, "Draw at least 1 card")
    .max(5, "Draw at most 5 cards"),
  closing: line.max(600).optional(),
};

// ───────── Bouquet ─────────

export const FLOWER_KINDS = [
  "rose",
  "tulip",
  "sunflower",
  "lily",
  "daisy",
  "peony",
  "carnation",
  "lavender",
  "forget-me-not",
] as const;
export type FlowerKind = (typeof FLOWER_KINDS)[number];

/** Each flower's name and traditional meaning, used unless a config sets its own. */
export const FLOWER_INFO: Record<FlowerKind, { name: string; meaning: string }> = {
  rose: { name: "Rose", meaning: "Love, plain and simple" },
  tulip: { name: "Tulip", meaning: "Perfect, deep love" },
  sunflower: { name: "Sunflower", meaning: "Adoration and loyalty" },
  lily: { name: "Lily", meaning: "Devotion" },
  daisy: { name: "Daisy", meaning: "Innocence and cheer" },
  peony: { name: "Peony", meaning: "A happy life together" },
  carnation: {
    name: "Carnation",
    meaning: "Admiration, and a heart that aches for you",
  },
  lavender: { name: "Lavender", meaning: "Calm and devotion" },
  "forget-me-not": { name: "Forget-me-not", meaning: "True love and memories" },
};

export const FLOWER_COLOURS = ["red", "pink", "white", "yellow", "purple", "blue", "peach"] as const;

export const bouquetFields = {
  flowers: z
    .array(
      z.strictObject({
        flower: z.enum(FLOWER_KINDS),
        colour: z.enum(FLOWER_COLOURS).optional(),
        meaning: line.max(80).optional(),
        message: line.max(400),
      }),
    )
    .min(3, "Use at least 3 flowers")
    .max(9, "Use at most 9 flowers"),
  note: line.max(1000).optional(),
};

// ───────── Crossword ─────────

export const crosswordFields = {
  words: z
    .array(
      z.strictObject({
        answer: z
          .string()
          .trim()
          .regex(/^[A-Za-z]{2,12}$/, "Answers are 2–12 letters, no spaces or punctuation"),
        clue: line.max(160),
      }),
    )
    .min(4, "Use at least 4 words")
    .max(12, "Use at most 12 words"),
  sentence: line.max(400).optional(),
  afterword: line.max(2000).optional(),
};

/** Extra crossword checks: the words must fit one connected grid, and the sentence must name every word. */
export function checkCrossword(c: { words: { answer: string }[]; sentence?: string }, ctx: z.core.$RefinementCtx) {
  if (
    c.words.length >= 4 &&
    c.words.every((w) => /^[A-Za-z]{2,12}$/.test(w.answer)) &&
    !layoutCrossword(c.words.map((w) => w.answer))
  ) {
    ctx.addIssue({
      code: "custom",
      path: ["words"],
      message: "These answers can't all be linked in a 12 × 12 grid. Use answers that share more letters.",
    });
  }
  if (c.sentence) {
    const used = [...c.sentence.matchAll(/\{(\d+)\}/g)].map((m) => Number(m[1]));
    const missing = c.words.map((_, i) => i + 1).filter((n) => !used.includes(n));
    const unknown = used.filter((n) => n < 1 || n > c.words.length);
    if (missing.length || unknown.length) {
      ctx.addIssue({
        code: "custom",
        path: ["sentence"],
        message: `Use each of {1} to {${c.words.length}} once${missing.length ? `; missing {${missing.join("}, {")}}` : ""}${unknown.length ? `; no word {${unknown.join("}, {")}}` : ""}`,
      });
    }
  }
}

// ───────── Fortune cookies ─────────

export const fortuneCookiesFields = {
  fortunes: z
    .array(z.strictObject({ text: line.max(200), lucky: line.max(40).optional() }))
    .min(3, "Use at least 3 fortunes")
    .max(12, "Use at most 12 fortunes"),
  jarLabel: line.max(24).default("Fortunes"),
};

// ───────── Whack-a-mole ─────────

export const WHACK_SPEEDS = {
  gentle: 1700,
  normal: 1250,
  lively: 900,
} as const;

export const whackAMoleFields = {
  photos: z
    .array(
      z.strictObject({
        file: photoFileSchema,
        alt: z.string().trim().min(1, "Describe the photo for screen readers"),
        message: line.max(160),
      }),
    )
    .min(3, "Use at least 3 photos")
    .max(9, "Use at most 9 photos")
    .refine((photos) => new Set(photos.map((p) => p.file)).size === photos.length, "Each photo may appear only once"),
  speed: z.enum(["gentle", "normal", "lively"]).default("gentle"),
};

// ───────── Password vault ─────────

export const passwordVaultFields = {
  layers: z
    .array(z.strictObject({ question: line.max(300), answers, clue: line.max(200) }))
    .min(1, "Use at least 1 question")
    .max(6, "Use at most 6 questions"),
  password: z.strictObject({ clue: line.max(200), answers }),
  message: z.strictObject({
    title: line.max(60).default("Unlocked"),
    body: line.max(2000),
  }),
};
