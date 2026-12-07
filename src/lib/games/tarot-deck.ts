/**
 * The built-in tarot deck: original cards, each with a reading for the first,
 * second and third position (later positions reuse the third), a theme that
 * steers the ending, and special endings for some pairs of cards.
 */
import type { TarotTheme } from "@/lib/contracts/extra-games-more";
import { shuffle, type Rand } from "./logic";

type Symbol = "heart" | "moon" | "sun" | "star" | "key" | "dove" | "candle" | "rose" | "ring" | "snowflake";
export type TarotCard = { name: string; symbol: Symbol; theme: TarotTheme; readings: string[] };

export const TAROT_DECK: TarotCard[] = [
  // ── Passion
  {
    name: "The Kiss",
    symbol: "heart",
    theme: "passion",
    readings: [
      "Your past holds one kiss you still think about at random moments. In the shower. In meetings. Interesting.",
      "Right now, someone is thinking about kissing you. The cards won't say who. (It's me.)",
      "Your future has a kiss in it so good you'll forget your own name. Write it down somewhere, just in case.",
    ],
  },
  {
    name: "The Flame",
    symbol: "candle",
    theme: "passion",
    readings: [
      "Something lit a fire in you a while ago. It hasn't gone out. It has, in fact, been redecorating.",
      "Things are getting warm. Hm. Very warm. Should I open a window?",
      "The flame grows. Keep a fire extinguisher nearby, and me nearer.",
    ],
  },
  {
    name: "The Rose",
    symbol: "rose",
    theme: "passion",
    readings: [
      "Someone once looked at you the way people look at roses. Closely. Carefully. A little dazzled.",
      "You are blooming right now and it is honestly distracting.",
      "Roses ahead. Lots of them. Someone is going to run out of vases.",
    ],
  },
  {
    name: "The Slow Dance",
    symbol: "moon",
    theme: "passion",
    readings: [
      "Your past contains a song you can't hear without thinking of a certain person's hands on your waist.",
      "The cards suggest a slow dance in the kitchen. Tonight. Socks allowed.",
      "One day soon you'll be swaying to no music at all, and it will be perfect.",
    ],
  },
  {
    name: "The Stare",
    symbol: "star",
    theme: "passion",
    readings: [
      "There was a look across a room once. You know the one. The cards blushed.",
      "Someone is staring at you right now. Don't turn around. Fine, turn around. It's me.",
      "In your future: eye contact so long it becomes a lifestyle.",
    ],
  },
  {
    name: "The Hot Cocoa",
    symbol: "sun",
    theme: "passion",
    readings: [
      "You have been sweet for a long time. Possibly too sweet. Doctors are concerned.",
      "You are warm, sweet, and slightly too hot to touch. Like cocoa. Exactly like cocoa.",
      "A future of marshmallows, and of someone stealing sips of yours on purpose.",
    ],
  },
  // ── Comfort
  {
    name: "The Blanket",
    symbol: "snowflake",
    theme: "comfort",
    readings: [
      "Once, someone tucked you in and you pretended to be asleep so they'd stay. The cards know.",
      "You need a blanket, a snack, and a hug, in that order. The cards will allow a different order.",
      "Your future is soft. Like, very soft. Blanket-fort soft.",
    ],
  },
  {
    name: "The Hug",
    symbol: "heart",
    theme: "comfort",
    readings: [
      "There's a hug in your past that fixed a whole bad week. It's still on file.",
      "The cards prescribe one long hug. Minimum eight seconds. No early release.",
      "So many hugs ahead that your ribs have filed a complaint in advance.",
    ],
  },
  {
    name: "The Kettle",
    symbol: "candle",
    theme: "comfort",
    readings: [
      "Someone has made you tea exactly the way you like it. Remember that. It's love in a mug.",
      "Put the kettle on. The cards say everything is better after tea, including the cards.",
      "Your future smells like toast and someone humming in the kitchen.",
    ],
  },
  {
    name: "The Sleepy Sunday",
    symbol: "sun",
    theme: "comfort",
    readings: [
      "Your past is full of lazy mornings that somehow turned into lazy afternoons. No regrets.",
      "Today calls for doing nothing, together, very slowly.",
      "Many Sundays ahead. None of them involve an alarm.",
    ],
  },
  {
    name: "The Matching Pyjamas",
    symbol: "snowflake",
    theme: "comfort",
    readings: [
      "You once claimed matching outfits were cringe. The cards have kept the receipts.",
      "Right now, you are one pair of matching pyjamas away from total happiness.",
      "A future photo exists of you two in matching pyjamas. It will be framed. Possibly enlarged.",
    ],
  },
  {
    name: "The Dove",
    symbol: "dove",
    theme: "comfort",
    readings: [
      "Peace came into your life quietly, and decided to stay.",
      "Everything is calm. Breathe. You're loved. That's it, that's the reading.",
      "A gentle future, the kind you can rest your head on.",
    ],
  },
  // ── Mischief
  {
    name: "The Stolen Hoodie",
    symbol: "key",
    theme: "mischief",
    readings: [
      "In your past: a hoodie that was 'borrowed'. It has not been seen by its owner since.",
      "You are, at this very moment, wearing or plotting to wear something that isn't yours.",
      "Your future holds many hoodies, none of which you paid for.",
    ],
  },
  {
    name: "The Last Slice",
    symbol: "star",
    theme: "mischief",
    readings: [
      "You once ate the last slice and blamed the cat. There is no cat. The cards know.",
      "Someone is saving you the last bite of something. Be worthy of it.",
      "There will be a fight over the last slice. You will win. You always win.",
    ],
  },
  {
    name: "The Blanket Thief",
    symbol: "moon",
    theme: "mischief",
    readings: [
      "Night after night, the blanket migrated to your side. Mysterious. Unsolved. (It's you.)",
      "The cards see a blanket burrito. The cards see you inside it. The cards see someone cold.",
      "You will steal the covers for many years to come, and someone will let you.",
    ],
  },
  {
    name: "The Snack Raid",
    symbol: "key",
    theme: "mischief",
    readings: [
      "There were midnight snacks. There were witnesses. The witness was me, and I was jealous.",
      "Your hand is in a snack bag right now, isn't it. Share.",
      "A future of 2 am kitchen raids, giggling, trying not to wake anyone.",
    ],
  },
  {
    name: "The Bad Pun",
    symbol: "sun",
    theme: "mischief",
    readings: [
      "You have laughed at a terrible joke just to be nice. Thank you for your service.",
      "Right now: you're un-be-leaf-ably cute. Sorry. The card made me say it.",
      "Your future is full of puns. Groan now to save time.",
    ],
  },
  {
    name: "The Snowball",
    symbol: "snowflake",
    theme: "mischief",
    readings: [
      "You once started something you couldn't finish. It was a snowball fight. You lost.",
      "Someone is plotting to surprise you. Keep your guard down. Trust me.",
      "A snowball is coming your way. Then a kiss, to say sorry. Mostly the kiss.",
    ],
  },
  // ── Destiny
  {
    name: "The Ring",
    symbol: "ring",
    theme: "destiny",
    readings: [
      "Some things are circles: they come back around. Like you, coming back to me every time.",
      "The cards are being very quiet about this one. Suspiciously quiet.",
      "Something shiny in your future. The cards refuse to elaborate. Wink.",
    ],
  },
  {
    name: "The Key",
    symbol: "key",
    theme: "destiny",
    readings: [
      "You found the key to someone's heart a while ago and you didn't even have to look hard.",
      "You hold a key right now. Please don't lose it. It's the only copy.",
      "A door is opening ahead. There's a home on the other side, and it has your name on the mailbox.",
    ],
  },
  {
    name: "The Two Doves",
    symbol: "dove",
    theme: "destiny",
    readings: [
      "Two paths crossed, and kept walking side by side. Coincidence? The cards say no.",
      "Right now, two birds are sitting very close on one branch. It's not a metaphor. Okay, it's a metaphor.",
      "Two doves, one nest, a lifetime of arguing over twigs.",
    ],
  },
  {
    name: "The North Star",
    symbol: "star",
    theme: "destiny",
    readings: [
      "When things got lost, something always pointed you home. Someone, actually.",
      "You are someone's North Star. They navigate by you. Please don't move.",
      "Wherever you're going, someone will be following the same star.",
    ],
  },
  {
    name: "The Wish",
    symbol: "star",
    theme: "destiny",
    readings: [
      "You made a wish once and forgot about it. It didn't forget about you.",
      "A wish is being granted as we speak. Please hold.",
      "Every wish you make from now on has a co-signer.",
    ],
  },
  {
    name: "The Forever",
    symbol: "ring",
    theme: "destiny",
    readings: [
      "In your past: the moment someone decided you were it. You may not have noticed. They did.",
      "The present is a good place to start a forever. Just saying.",
      "The cards see a very long future. The cards had to get a longer table.",
    ],
  },
];

/** The ending when one theme leads the spread. */
export const THEME_ENDINGS: Record<TarotTheme, string> = {
  passion: "The cards are fanning themselves. Your fate is hot, sweet and very, very kissable. Proceed accordingly.",
  comfort: "The cards see a soft, warm life with someone who makes you tea without asking. You are already holding the mug.",
  mischief: "The cards conclude you are a menace, and adored. Keep stealing hoodies. It's working.",
  destiny: "The cards don't usually say this, but: this one's written in the stars. In ink. Permanent ink.",
};

/** When both cards of a pair are drawn, this ending wins. */
export const PAIR_ENDINGS: { cards: [string, string]; ending: string }[] = [
  { cards: ["The Stolen Hoodie", "The Blanket Thief"], ending: "A hoodie thief AND a blanket thief? The cards call this a serial cozy criminal. Sentence: life, with me." },
  { cards: ["The Kiss", "The Ring"], ending: "A kiss and a ring in one reading. The cards have gone pale. The cards need to sit down." },
  { cards: ["The Kettle", "The Blanket"], ending: "Tea and a blanket. The cards have nothing to add. This is the whole dream." },
  { cards: ["The Last Slice", "The Snack Raid"], ending: "Your destiny is snacks. Shared snacks. Mostly shared. Some shared." },
  { cards: ["The Slow Dance", "The Forever"], ending: "One slow dance that just… never stops. The cards will keep the music on." },
  { cards: ["The Two Doves", "The Key"], ending: "Two doves and a key: a home of your own, with two names on the door." },
  { cards: ["The Hot Cocoa", "The Snowball"], ending: "A snowball fight, then cocoa. Then another snowball fight to earn more cocoa. Excellent strategy." },
  { cards: ["The Stare", "The Kiss"], ending: "A long look, then a kiss. The cards suggest skipping the look. The cards are impatient." },
];

const PRIORITY: TarotTheme[] = ["destiny", "passion", "comfort", "mischief"];

/** Draws one card per position, each turned upside down now and then. */
export function drawSpread<T>(deck: readonly T[], positions: number, rand: Rand = Math.random): { card: T; reversed: boolean }[] {
  return shuffle(deck, rand)
    .slice(0, positions)
    .map((card) => ({ card, reversed: rand() < 0.25 }));
}

/** The reading for a card in a position: the position's reading, or the last one the card has. */
export const readingFor = (card: { readings: readonly string[] }, position: number) =>
  card.readings[Math.min(position, card.readings.length - 1)]!;

/** A pair ending if a special pair was drawn; otherwise the leading theme's (ties go by PRIORITY). */
export function spreadEnding(
  cards: readonly { name: string; theme: TarotTheme }[],
  themeEndings: Record<TarotTheme, string> = THEME_ENDINGS,
  pairs = PAIR_ENDINGS,
): { ending: string; theme: TarotTheme | null } {
  const names = new Set(cards.map((c) => c.name));
  const pair = pairs.find((p) => names.has(p.cards[0]) && names.has(p.cards[1]));
  if (pair) return { ending: pair.ending, theme: null };
  const counts = new Map<TarotTheme, number>();
  for (const c of cards) counts.set(c.theme, (counts.get(c.theme) ?? 0) + 1);
  const top = Math.max(...counts.values());
  const theme = PRIORITY.find((t) => counts.get(t) === top)!;
  return { ending: themeEndings[theme], theme };
}

export const REVERSED_LINES = [
  "(Reversed. Which means the same thing, but more so.)",
  "(Upside down. The card is showing off.)",
  "(Reversed. The card did a little flip for you.)",
];
