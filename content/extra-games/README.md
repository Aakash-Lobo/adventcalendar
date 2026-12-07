# Extra games

Twenty-four extra activities, built separately from the six original games, which are unchanged:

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
| `escape-room` | One love-themed room. Answer, dial, order and choice puzzles sit on objects; they give door-code characters and pocket items, and some stay padlocked until the right item is used | The door opens |
| `tarot` | A candlelit fortune-teller deals a random spread from 24 flirty cards (some reversed); the leading theme or a special pair decides the ending | The last card is read |
| `bouquet` | A wrapped bouquet; tap a flower and a tag swings out with its meaning and your message | Every flower's tag is read |
| `crossword` | A crossword laid out automatically from your answers, which in order make a sentence | The grid is full and correct |
| `fortune-cookies` | A jar of cookies; whichever is cracked, the fortunes come out in your order. The last cookie is golden | The last fortune is read |
| `whack-a-mole` | Your photos pop up in faster and faster rounds, with streak points, a golden photo and lumps of coal; escapes and coal cost a heart | The last round ends |
| `password-vault` | A vault door with a lock per question, then a password; each wrong answer bolts on a penalty question. It swings open on a glowing heart and your message | The vault opens |
| `guess-word` | Guess a 4–7 letter romantic word; gold is the right spot, rose is in the word | The word is guessed |
| `word-search` | Your words hidden in any direction; the leftover letters spell a secret | Every word is found |
| `decode-thoughts` | A sentence built from plain words, scrambles and sound-alike picture sums | The sentence is decoded |
| `wish-stars` | Tap the real stars to send them shooting with a wish; planes and fireflies are fakes | Every wish is made |
| `constellations` | Join stars into built-in shapes, each revealing a message | The last shape is drawn |
| `maze` | Find your way to me; funny objects in the gates shuffle, flip or fog the maze | The goal is reached |
| `flip-book` | A memory book of photo pages and captions with a sealed last page | The seal is opened |
| `find-it` | Find the listed things in a busy love-themed bedroom; nothing is highlighted | Everything is found |

Every game has Play again. The first fifteen have Skip to message at once, and no timers, lives or ways to fail. The twelve newer or reworked games (escape room, tarot, whack-a-mole, vault and the eight newest) show Skip only after 5 minutes of play, and all of them but tarot and the flip book have hearts (`lives`, 1–9): a mistake costs one, and with none left, Try again restarts the game. The letter, cassette, newspaper, bouquet, crossword and flip book stay usable after they are done, so they can be re-read or replayed.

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
| `escape-room` | `locks`: 2–9 of `{ object, kind, prompt, clue, reward?, gives?, needs? }` plus `answers` (kind `answer`), `code` 3–4 digits (`dial`), `steps` 3–6 (`order`) or `options` + `correct` (`choice`) · `door { needs?, title?, message }` · `lives` (5). `object` is one of `record-player`, `music-box`, `photo-frame`, `ring-box`, `perfume`, `diary`, `roses`, `letters`, `teddy`, each once; items are `key`, `tiny-key`, `record`, `love-note`, `gem`, each given once; the room must be finishable |
| `tarot` | `reader` (Madame Mistletoe) · `greeting` · `positions` 1–5 (Past, Present, Future) · `endings` per theme (`passion`, `comfort`, `mischief`, `destiny`) · `deck`: 6–30 of `{ name, symbol, theme, readings 1–5 }` (24 built in) · `closing`. `symbol` is one of `heart`, `moon`, `sun`, `star`, `key`, `dove`, `candle`, `rose`, `ring`, `snowflake` |
| `bouquet` | `flowers`: 3–9 of `{ flower, colour?, meaning?, message }` · `note` (shown once every tag is read). `flower` is one of `rose`, `tulip`, `sunflower`, `lily`, `daisy`, `peony`, `carnation`, `lavender`, `forget-me-not`, each with a built-in meaning that `meaning` replaces; `colour` is `red`, `pink`, `white`, `yellow`, `purple`, `blue` or `peach` |
| `crossword` | `words`: 4–12 of `{ answer, clue }` in sentence order; answers are 2–12 letters, letters only · `sentence` (optional template using `{1}`…`{n}`) · `afterword` |
| `fortune-cookies` | `fortunes`: 3–12 of `{ text, lucky? }` in order · `jarLabel` (Fortunes) |
| `whack-a-mole` | `photos`: 3–9 of `{ file, alt, message }` · `speed`: `gentle`, `normal` or `lively` (gentle) · `rounds` 1–5 (3) · `decoys` (true) · `lives` (5) |
| `password-vault` | `layers`: 1–6 of `{ question, answers, clue }` · `password { clue, answers }` · `penalties` of `{ question, answers }` (five built in; `[]` for none) · `message { title (Unlocked), body }` · `lives` (3) |
| `guess-word` | `word` 4–7 letters · `clue` · `reveal` · `lives` (6, one row each) |
| `word-search` | `words`: 4–10 of `{ word (3–10 letters), line? }` · `secret` (fills the spare squares) · `size` 8–12 (smallest that fits) · `lives` (5) |
| `decode-thoughts` | `thoughts`: 3–14 of `{ word, scramble?, picture? (1–3), also?, wrong? }` · `reveal` · `lives` (3). Pictures: `eye`, `ewe`, `bee`, `tea`, `sea`, `pear`, `knot`, `deer`, `heart`, `leaf`, `can`, `log`, `moon`, `ring`, `sun`, `rose` |
| `wish-stars` | `wishes` 3–12 · `fakes` 0–4 (3) · `ending` · `lives` (3) |
| `constellations` | `constellations`: 1–4 of `{ shape, name?, message }` · `fillers` 0–6 (4) · `lives` (5). Shapes: `heart`, `ring`, `key`, `dove`, `crown`, `cup`, `house`, `arrow` |
| `maze` | `gates`: 1–4 of `{ object, line?, effect? }` · `size` `small`/`medium`/`large` (medium) · `traps` 0–4 (2) · `ending` · `lives` (3). Objects: `cat`, `snowman`, `laundry`, `puppy`, `reindeer`, `mistletoe`, `cake`, `gift`; effects `shuffle`, `flip`, `fog` |
| `flip-book` | `cover { title, subtitle? }` · `pages`: 2–16 of `{ file, alt, caption?, date? }` · `seal { title (Sealed until now), message }` |
| `find-it` | `items`: 4–8 of `{ item, line? }` · `lives` (5). Items: `love-letter`, `ring-box`, `heart-mug`, `teddy`, `rose`, `perfume`, `polaroid`, `heart-sock`, `lipstick`, `chocolates`, `key`, `earring`, `headphones`, `cat` |

Photos: .jpg .jpeg .png .webp .avif. The jigsaw crops photos to fill the board, as `object-fit: cover` does; so do the newspaper photo, the whack-a-mole frames and the flip-book pages.

### Tips for the later games

- **Typed answers** (escape room, vault) ignore capitals, spaces, punctuation and accents, so `Mistle-toe!` matches `mistletoe`. List every answer you would accept in `answers`, e.g. `["4", "four"]`. Clues are always free.
- **Spin the wheel** lands on `slices` top to bottom, one per spin. Put the funny ones first and the romantic one last. Decoys make the wheel look random, but never win.
- **Love quiz:** funny and romantic questions can come in any order. Give a choice question a `correct` answer only if you want a gentle "try again" on the others.
- **Escape room:** the door code is the `reward` characters in the order the locks are listed; rewards `2`, `1`, `4` make the code `214`. Puzzles can be solved in any order, except that a lock with `needs` waits for its item. The validator plays the room through and says if an item is never given or the door can't be reached.
- **Fortune cookies:** whichever cookie is picked, yours come out in the order written, so the last one can be the most romantic.
- **Tarot** is random each time: a quarter of the cards come out reversed, and a reading's ending comes from a special pair if one is drawn, otherwise from the leading theme.
- **Crossword:** every answer must cross another, so the answers need to share letters. The validator says when a set can't be linked in a 12 × 12 grid; swapping or rewording a word usually fixes it. One-letter words such as "I" can't be grid entries, so put them in `sentence` instead, e.g. `sentence: "I {1} you {2}"`. The template must use each of `{1}` to `{n}` once.
- **Whack-a-mole:** each round is quicker than the one before, starting from the `speed`; reduced motion doubles every time. Points are 10 a bop, multiplied up to ×3 by a streak; the golden photo is 50 and coal is −20.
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
- for the later games (`tests/extra-games/more.spec.ts`): the wheel's landing order and decoys, the quiz's "No" never counting, wrong answers and door codes, the vault's lamps, the crossword's checking and sentence, and whack-a-mole rounds and coal, the vault's penalties, hearts and Try again, the 5-minute Skip, and a full solve of every newer game.

`npm run check` already covers the unit tests, typecheck and lint for these files.

## Where things live

- `src/lib/contracts/extra-games.ts`: the config rules, default wording and media references. The later ten games' fields and wording are in `extra-games-more.ts`, and the eight newest and the hearts in `extra-games-new.ts`, beside it.
- `src/lib/games/extra-logic.ts` and `extra-logic-more.ts`, `extra-logic-new.ts` and `tarot-deck.ts`: the pure game rules, including the crossword layout (unit tested).
- `src/lib/content/extra-games-load.ts`: folder validation.
- `src/app/calendar/extra-games/`: `ExtraGameHost` (the shared frame), the twenty-four engines (the bedroom drawing is in `bedroom.tsx`), `AnswerForm` (the typed-answer box shared by the escape room and vault), `extra-games.module.css` for the first six, and one CSS module per later game. All use theme tokens only.
- `src/app/dev/extra-games/`: the preview page and its media route (`/dev/extra-games/media/<private|fixtures>/<file>`, which serves only files a valid config names). They exist only in `next dev` or with `EXTRA_GAMES_PREVIEW=on`, and never touch auth, Supabase, days or progress.

## Not wired into the calendar yet

These games can't be assigned to a day yet. That was deliberate, so that no existing file changed. To wire them in later, register each type in:

1. `src/lib/contracts/games.ts`: add the types to `GAME_TYPES` and their schemas to `gameConfigSchema`.
2. `src/app/calendar/games/GameHost.tsx`: add the `ENGINES` and `INTRO` entries. Pass `media` from `useSignedUrl`, `text` from the UI text, and `onComplete`. `ExtraGameProps` mirrors `GameProps`.
3. `src/lib/contracts/ui-text.ts`: add the `EXTRA_TEXT` keys.
4. `src/lib/content/load.ts` (`mediaReferences`) and `src/app/api/days/[day]/media/route.ts` (`referencedFiles`): add the photo-memory, jigsaw, cassette, newspaper and whack-a-mole files. `extraMediaFiles()` already lists them.
5. The content tests that expect exactly six types, the activity templates list, `docs/CREATOR-GUIDE.md` §6, and the e2e `GAMES`/`SOLVE` maps.
