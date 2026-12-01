import { z } from "zod";

/** The six reusable activity types. A day without `game` is message-only. */
export const GAME_TYPES = ["memory", "trivia", "word", "hidden", "picture", "tree"] as const;
export type GameType = (typeof GAME_TYPES)[number];

/** Built-in, original Christmas illustrations usable when no personal photo is supplied. */
export const ILLUSTRATION_IDS = [
  "heart-ornament",
  "candle",
  "gift",
  "snowflake",
  "dove",
  "heart-tree",
  "bell",
  "mistletoe",
  "winter-village",
] as const;
export const illustrationIdSchema = z.enum(ILLUSTRATION_IDS);

/** A media file name relative to the content folder's `media/` directory. */
export const PHOTO_EXTENSIONS = [".jpg", ".jpeg", ".png", ".webp", ".avif"] as const;
export const AUDIO_EXTENSIONS = [".mp3", ".m4a", ".ogg"] as const;

const mediaFileSchema = (extensions: readonly string[]) =>
  z
    .string()
    .min(1)
    .regex(/^[A-Za-z0-9][A-Za-z0-9._\-/]*$/, "Use letters, numbers, dots, dashes, underscores, and folders only")
    .refine((name) => !name.split("/").includes(".."), "Must stay inside the media folder")
    .refine(
      (name) => extensions.some((ext) => name.toLowerCase().endsWith(ext)),
      `Must end with one of: ${extensions.join(", ")}`,
    );

export const photoFileSchema = mediaFileSchema(PHOTO_EXTENSIONS);
export const audioFileSchema = mediaFileSchema(AUDIO_EXTENSIONS);

export const photoRefSchema = z.strictObject({
  file: photoFileSchema,
  alt: z.string().trim().min(1, "Describe the photo for screen readers"),
});

const gameCommon = {
  title: z.string().trim().min(1).optional(),
  intro: z.string().trim().min(1).optional(),
};

/** Memory matching: four pairs, each a personal photo or an included illustration. No move limit. */
export const memoryCardSchema = z.union([
  photoRefSchema,
  z.strictObject({ illustration: illustrationIdSchema }),
]);
export const memoryGameSchema = z.strictObject({
  type: z.literal("memory"),
  ...gameCommon,
  cards: z.array(memoryCardSchema).length(4, "Memory matching needs exactly 4 cards (4 pairs)"),
});

/** Trivia: three multiple-choice questions with gentle feedback and optional hints. */
export const triviaQuestionSchema = z
  .strictObject({
    question: z.string().trim().min(1),
    options: z.array(z.string().trim().min(1)).min(2).max(4),
    answer: z.number().int().min(0),
    hint: z.string().trim().min(1).optional(),
  })
  .refine((q) => q.answer < q.options.length, {
    message: "answer must be the index (starting at 0) of one of the options",
    path: ["answer"],
  });
export const triviaGameSchema = z.strictObject({
  type: z.literal("trivia"),
  ...gameCommon,
  questions: z.array(triviaQuestionSchema).length(3, "Trivia needs exactly 3 questions"),
});

/** Word puzzle: arrange the shuffled words of a short phrase (tap or drag). */
export const wordGameSchema = z.strictObject({
  type: z.literal("word"),
  ...gameCommon,
  phrase: z
    .string()
    .trim()
    .refine((p) => {
      const n = p.split(/\s+/).filter(Boolean).length;
      return n >= 3 && n <= 10;
    }, "The phrase must have between 3 and 10 words"),
  hint: z.string().trim().min(1).optional(),
});

/** Hidden objects: find six objects in an included illustration; hints highlight the remaining area. */
export const hiddenGameSchema = z.strictObject({
  type: z.literal("hidden"),
  ...gameCommon,
  scene: z.literal("winter-village").default("winter-village"),
});

/** Picture puzzle: 3×3 swap tiles. Uses a personal photo, or falls back to an illustration. */
export const pictureGameSchema = z.strictObject({
  type: z.literal("picture"),
  ...gameCommon,
  photo: photoRefSchema.optional(),
  illustration: illustrationIdSchema.default("heart-tree"),
});

/** Decorate the tree: place five heart ornaments; any arrangement completes it. */
export const treeGameSchema = z.strictObject({
  type: z.literal("tree"),
  ...gameCommon,
});

export const gameConfigSchema = z.discriminatedUnion("type", [
  memoryGameSchema,
  triviaGameSchema,
  wordGameSchema,
  hiddenGameSchema,
  pictureGameSchema,
  treeGameSchema,
]);
export type GameConfig = z.infer<typeof gameConfigSchema>;

/** Built-in line drawings a letter can carry beneath its text. */
export const LETTER_DRAWINGS = ["cow"] as const;
export const letterDrawingSchema = z.enum(LETTER_DRAWINGS);

/** Letter (from the extra games): a sealed envelope opens to one letter; the day's message follows. */
export const letterDayGameSchema = z.strictObject({
  type: z.literal("letter"),
  ...gameCommon,
  greeting: z.string().trim().min(1).optional(),
  body: z.string().trim().min(1).max(6000, "Keep the letter under 6000 characters"),
  signature: z.string().trim().min(1).optional(),
  drawing: letterDrawingSchema.optional(),
});

/** Loves me / loves me not (from the extra games): pick every petal; the last says "loves me". The day's message follows. */
export const lovesMeDayGameSchema = z.strictObject({
  type: z.literal("loves-me"),
  ...gameCommon,
  petals: z.int().min(5, "Use at least 5 petals").max(15, "Use at most 15 petals").default(9),
  lovesMe: z.string().trim().min(1).default("Loves me…"),
  lovesMeNot: z.string().trim().min(1).default("Loves me not…"),
  final: z.string().trim().min(1).default("Loves me!"),
});

/** What a day's `game` may be: one of the six games, a letter, or loves me / loves me not. */
export const dayGameSchema = z.discriminatedUnion("type", [
  ...gameConfigSchema.options,
  letterDayGameSchema,
  lovesMeDayGameSchema,
]);
export type DayGame = z.infer<typeof dayGameSchema>;

/** Day games that play in the extra games' frame rather than the six-game host. */
export type ExtraDayGame = Extract<DayGame, { type: "letter" | "loves-me" }>;
export function isExtraDayGame(game: DayGame): game is ExtraDayGame {
  return game.type === "letter" || game.type === "loves-me";
}

/** Saved output of the tree game: five ornament positions as fractions of the tree area. */
export const treeDecorationSchema = z.strictObject({
  ornaments: z
    .array(z.strictObject({ x: z.number().min(0).max(1), y: z.number().min(0).max(1) }))
    .length(5),
});
export type TreeDecoration = z.infer<typeof treeDecorationSchema>;
