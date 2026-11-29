# Extra games

Six extra activities, built separately from the six original games, which are unchanged:

| Type | What it is | Completes when |
|---|---|---|
| `loves-me` | Pick petals off a daisy; the last petal always says "loves me" | The last petal is picked |
| `photo-memory` | Find the pairs among 4–8 of your own photos, with an optional caption per pair | Every pair is found |
| `jigsaw` | Your photo cut into 4×4 pieces that start shuffled and turned; drag or tap them into place, tap a picked-up piece again to turn it; Hint shows the whole picture for 3 seconds, then rests for 15 seconds | Every piece is home and upright |
| `love-calculator` | Two names, some very serious "science", and a gauge that lands on *your* score | The result appears |
| `letter` | A sealed envelope: the flap lifts and the letter rises out; it folds back in and can be reopened | The letter is fully out |
| `cassette` | A retro tape player for one recording (mp3, m4a, ogg or wav) | The tape plays to the end |

Every game has Skip to message and Play again, and no timers, lives or ways to fail.

## Customise

1. Copy a file from `templates/` into **`content/private/extra-games/`**. That folder is gitignored, so personal content never reaches Git. Name the file like `01-letter.yaml`: lowercase letters, numbers and dashes.
2. Fill in every `[[placeholder]]`. Photos and audio go in `content/private/extra-games/media/`.
3. Check it:
   ```
   npx tsx scripts/extra-games-validate.ts
   ```
   Any problem is reported with the file, the field and what to fix, e.g. `01-memory.yaml › pairs.2.file: Missing media file media/c.png`.
4. Look at it: run `npm run dev` and open <http://localhost:3000/dev/extra-games>. Edit the YAML and refresh. Your games appear as tabs marked **· yours**, next to the neutral samples from `fixtures/`. Any problem in your files is listed at the top of the page.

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

Photos: .jpg .jpeg .png .webp .avif. The jigsaw crops photos to fill the board, as `object-fit: cover` does.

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
- all four themes and reduced motion;
- that the audio really plays;
- that the preview media route serves only referenced files.

`npm run check` already covers the unit tests, typecheck and lint for these files.

## Where things live

- `src/lib/contracts/extra-games.ts`: the config rules, default wording and media references.
- `src/lib/games/extra-logic.ts`: the pure game rules (unit tested).
- `src/lib/content/extra-games-load.ts`: folder validation.
- `src/app/calendar/extra-games/`: `ExtraGameHost` (the shared frame), the six engines, and `extra-games.module.css`, which uses theme tokens only.
- `src/app/dev/extra-games/`: the preview page and its media route (`/dev/extra-games/media/<private|fixtures>/<file>`, which serves only files a valid config names). They exist only in `next dev` or with `EXTRA_GAMES_PREVIEW=on`, and never touch auth, Supabase, days or progress.

## Not wired into the calendar yet

These games can't be assigned to a day yet. That was deliberate, so that no existing file changed. To wire them in later, register each type in:

1. `src/lib/contracts/games.ts`: add the types to `GAME_TYPES` and their schemas to `gameConfigSchema`.
2. `src/app/calendar/games/GameHost.tsx`: add the `ENGINES` and `INTRO` entries. Pass `media` from `useSignedUrl`, `text` from the UI text, and `onComplete`. `ExtraGameProps` mirrors `GameProps`.
3. `src/lib/contracts/ui-text.ts`: add the `EXTRA_TEXT` keys.
4. `src/lib/content/load.ts` (`mediaReferences`) and `src/app/api/days/[day]/media/route.ts` (`referencedFiles`): add the photo-memory, jigsaw and cassette files. `extraMediaFiles()` already lists them.
5. The content tests that expect exactly six types, the activity templates list, `docs/CREATOR-GUIDE.md` §6, and the e2e `GAMES`/`SOLVE` maps.
