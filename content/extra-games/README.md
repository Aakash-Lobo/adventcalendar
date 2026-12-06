# Extra games

Sixteen extra activities, built separately from the six original games, which are unchanged:

| Type | What it is | Completes when |
|---|---|---|
| `loves-me` | Pick petals off a daisy; the last petal always says "loves me" | The last petal is picked |
| `photo-memory` | Find the pairs among 4–8 of your own photos, with an optional caption per pair | Every pair is found |
| `jigsaw` | Your photo cut into 4×4 pieces that start shuffled and turned; drag or tap them into place, tap a picked-up piece again to turn it; Hint shows the whole picture for 3 seconds, then rests for 15 seconds | Every piece is home and upright |
| `love-calculator` | Two names, some very serious "science", and a gauge that lands on *your* score | The result appears |
| `letter` | A sealed envelope: the flap lifts and the letter rises out; it folds back in and can be reopened | The letter is fully out |
| `cassette` | A retro tape player for one recording (mp3, m4a, ogg or wav) | The tape plays to the end |
| `spin-wheel` | A "random" wheel that lands on your slices in the order you wrote them; each slice is removed once it lands. Optional decoys fill the wheel but never win | The last slice lands |
| `love-quiz` | Funny and romantic questions, one at a time. "No" can never be chosen: it runs away, pleads, shrinks or does nothing | The final card appears |
| `newspaper` | A special edition that spins in like an old film: masthead, headline, stories, an optional photo, and a romantic stop-press note tucked inside | The stop-press note is opened |
| `escape-room` | A cozy living room. Riddles hide in objects; each one solved gives a character of the door code, and the door opens on your message | The door opens |
| `tarot` | A candlelit fortune-teller. Whichever card is drawn, your cards come out in order, each with its reading | The last card is read |
| `bouquet` | A wrapped bouquet; tap a flower and a tag swings out with its meaning and your message | Every flower's tag is read |
| `crossword` | A crossword laid out automatically from your answers, which in order make a sentence | The grid is full and correct |
| `fortune-cookies` | A jar of cookies; whichever is cracked, the fortunes come out in your order. The last cookie is golden | The last fortune is read |
| `whack-a-mole` | Your photos pop up from snowy burrows; bop each one once to collect its message. Misses don't count | Every photo is bopped |
| `password-vault` | A vault door with a lock per question, then a password; it swings open on a glowing heart and your message | The vault opens |

Every game has Skip to message and Play again, and no timers, lives or ways to fail. The letter, cassette, newspaper, bouquet and crossword stay usable after they are done, so they can be re-read or replayed.

## On a calendar day

Every one of these can be a day's game. Copy its day template from `content/templates/activities/` (for example `newspaper-game.md`) over a day file; the fields are the same as here, without `text:`. See `docs/GAMES-AND-MEDIA-GUIDE.md`. The rest of this page is about the separate preview.

## Customise

1. Copy a file from `templates/` into **`content/private/extra-games/`**. That folder is gitignored, so personal content never reaches Git. Name the file like `01-letter.yaml`: lowercase letters, numbers and dashes.
2. Fill in every `[[placeholder]]`. Photos and audio go in `content/private/extra-games/media/`.
3. Check it:
   ```
   npx tsx scripts/extra-games-validate.ts
   ```
   Any problem is reported with the file, the field and what to fix, e.g. `01-memory.yaml › pairs.2.file: Missing media file media/c.png`.
4. Look at it: run `npm run dev` and open <http://localhost:3000/dev/extra-games>. Edit the YAML and refresh. Your games appear as tabs marked **· yours**, next to the neutral samples from `fixtures/`. Any problem in your files is listed at the top of the page.

The same page also shows the six **calendar games** as tabs named by type and day (e.g. `memory · day 4`), read from the day files in `content/fixtures/days/` and, once it has a `calendar.yaml`, `content/private/`. Their photos come from that folder's `media/`. Use it to try every game side by side before deciding which goes on which day.

**Try the jigsaw with your own photo:** `content/private/extra-games/03-jigsaw.yaml` is already set up as a 4×4 puzzle. Put a photo at `content/private/extra-games/media/my-photo.jpg` (or change `file:` to match its name), refresh, and pick **jigsaw · yours**. Any shape of photo works; it is cropped to fill the board.

### Fields

Every game accepts `title`, `intro` and `text` (overrides for any button or label wording, e.g. `text: { letterOpen: "Öffnen" }`; the keys are listed in `EXTRA_TEXT` in `src/lib/contracts/extra-games.ts`).

| Type | Fields (defaults in brackets) |
|---|---|
| `loves-me` | `petals` 5–15 (9) · `lovesMe` · `lovesMeNot` · `final` |
| `photo-memory` | `pairs`: 4–8 of `{ file, alt, caption? }`; each photo used once |
| `jigsaw` | `photo { file, alt }` · `cols` 2–6 (4) · `rows` 2–6 (4) · `rotate` (true) |
| `love-calculator` | `names` [a, b] to prefill · `score` 0–999 (100; above 100 breaks the scale) · `steps` 1–8 lines · `verdict` |
| `letter` | `greeting` · `body` (plain text; a blank line starts a paragraph; up to 6000 characters) · `signature` |
| `cassette` | `audio { file, label }` · `tapeLabel` (max 40 characters) · `side` (max 12) · `note` |
| `spin-wheel` | `slices`: 3–10 of `{ label, result }`, labels up to 24 characters, in landing order · `decoys`: up to 6 labels that never win ([]) |
| `love-quiz` | `questions`: 3–12, each either `{ kind: choice, question, options: 2–4 of { label, reply? }, correct? }` or `{ kind: yes-no, question, no, pleas, yesReply? }` · `final { title, message }`. `no` is `run`, `plead`, `shrink` or `same` (run); `pleas` is 1–8 lines (five built in); `correct` counts from 0 |
| `newspaper` | `masthead` (The Daily Mistletoe) · `edition` (Special Christmas edition) · `price` (Priceless) · `date` · `headline` · `subhead` · `articles`: 1–3 of `{ headline, body }` · `photo { file, alt, caption? }` · `stopPress { title (Stop press), message }` |
| `escape-room` | `locks`: 2–6 of `{ object, prompt, answers, clue, reward }` · `door { title?, message }`. `object` is one of `tree`, `fireplace`, `gift`, `clock`, `stocking`, `window`, `bookshelf`, each used once; `reward` is one letter or digit |
| `tarot` | `reader` (Madame Mistletoe) · `greeting` · `cards`: 1–5 of `{ position, name, symbol, reading }` · `closing`. `symbol` is one of `heart`, `moon`, `sun`, `star`, `key`, `dove`, `candle`, `rose`, `ring`, `snowflake` |
| `bouquet` | `flowers`: 3–9 of `{ flower, colour?, meaning?, message }` · `note` (shown once every tag is read). `flower` is one of `rose`, `tulip`, `sunflower`, `lily`, `daisy`, `peony`, `carnation`, `lavender`, `forget-me-not`, each with a built-in meaning that `meaning` replaces; `colour` is `red`, `pink`, `white`, `yellow`, `purple`, `blue` or `peach` |
| `crossword` | `words`: 4–12 of `{ answer, clue }` in sentence order; answers are 2–12 letters, letters only · `sentence` (optional template using `{1}`…`{n}`) · `afterword` |
| `fortune-cookies` | `fortunes`: 3–12 of `{ text, lucky? }` in order · `jarLabel` (Fortunes) |
| `whack-a-mole` | `photos`: 3–9 of `{ file, alt, message }`, each photo once · `speed`: `gentle`, `normal` or `lively` (gentle) |
| `password-vault` | `layers`: 1–6 of `{ question, answers, clue }` · `password { clue, answers }` · `message { title (Unlocked), body }` |

Photos: .jpg .jpeg .png .webp .avif. The jigsaw crops photos to fill the board, as `object-fit: cover` does; so do the newspaper photo and the whack-a-mole frames.

### Tips for the later games

- **Typed answers** (escape room, vault) ignore capitals, spaces, punctuation and accents, so `Mistle-toe!` matches `mistletoe`. List every answer you would accept in `answers`, e.g. `["4", "four"]`. Clues are always free.
- **Spin the wheel** lands on `slices` top to bottom, one per spin. Put the funny ones first and the romantic one last. Decoys make the wheel look random, but never win.
- **Love quiz:** funny and romantic questions can come in any order. Give a choice question a `correct` answer only if you want a gentle "try again" on the others.
- **Escape room:** the door code is the `reward` characters in the order the locks are listed; rewards `2`, `1`, `4` make the code `214`. The riddles can be solved in any order.
- **Tarot and fortune cookies:** whichever card or cookie is picked, yours come out in the order written, so the last one can be the most romantic.
- **Crossword:** every answer must cross another, so the answers need to share letters. The validator says when a set can't be linked in a 12 × 12 grid; swapping or rewording a word usually fixes it. One-letter words such as "I" can't be grid entries, so put them in `sentence` instead, e.g. `sentence: "I {1} you {2}"`. The template must use each of `{1}` to `{n}` once.
- **Whack-a-mole:** `gentle` keeps each photo up for about 1.7 seconds, `normal` 1.25 and `lively` 0.9; twice as long with reduced motion.
- Answers to the escape room, vault and crossword reach the browser once their day is unlocked, like every game's content. Future days are never sent early.

## Test

```
npx vitest run tests/unit/extra-games
npx tsx scripts/extra-games-validate.ts --dir content/extra-games/fixtures
npm run build
npx playwright test --config playwright.extra-games.config.ts
```

The browser tests start the built app on port 3200 with `EXTRA_GAMES_PREVIEW=on`. They need no login or database. They play every game on desktop and on a phone, and check:

- completion, Play again and Skip;
- keyboard play;
- drag and right-click;
- all four themes and reduced motion, with no sideways scrolling, 44 px targets and readable text;
- that the audio really plays;
- that the preview media route serves only referenced files;
- for the later games (`tests/extra-games/more.spec.ts`): the wheel's landing order and decoys, the quiz's "No" never counting, wrong answers and door codes, the vault's lamps, the crossword's checking and sentence, and whack-a-mole misses.

`npm run check` already covers the unit tests, typecheck and lint for these files.

## Where things live

- `src/lib/contracts/extra-games.ts`: the config rules, default wording and media references. The later ten games' fields and wording are in `extra-games-more.ts` beside it.
- `src/lib/games/extra-logic.ts` and `extra-logic-more.ts`: the pure game rules, including the crossword layout (unit tested).
- `src/lib/content/extra-games-load.ts`: folder validation.
- `src/app/calendar/extra-games/`: `ExtraGameHost` (the shared frame), the sixteen engines, `AnswerForm` (the typed-answer box shared by the escape room and vault), `extra-games.module.css` for the first six, and one CSS module per later game. All use theme tokens only.
- `src/app/dev/extra-games/`: the preview page and its media route (`/dev/extra-games/media/<private|fixtures>/<file>`, which serves only files a valid config names). They exist only in `next dev` or with `EXTRA_GAMES_PREVIEW=on`, and never touch auth, Supabase, days or progress.

## Not wired into the calendar yet

These games can't be assigned to a day yet. That was deliberate, so that no existing file changed. To wire them in later, register each type in:

1. `src/lib/contracts/games.ts`: add the types to `GAME_TYPES` and their schemas to `gameConfigSchema`.
2. `src/app/calendar/games/GameHost.tsx`: add the `ENGINES` and `INTRO` entries. Pass `media` from `useSignedUrl`, `text` from the UI text, and `onComplete`. `ExtraGameProps` mirrors `GameProps`.
3. `src/lib/contracts/ui-text.ts`: add the `EXTRA_TEXT` keys.
4. `src/lib/content/load.ts` (`mediaReferences`) and `src/app/api/days/[day]/media/route.ts` (`referencedFiles`): add the photo-memory, jigsaw, cassette, newspaper and whack-a-mole files. `extraMediaFiles()` already lists them.
5. The content tests that expect exactly six types, the activity templates list, `docs/CREATOR-GUIDE.md` §6, and the e2e `GAMES`/`SOLVE` maps.
