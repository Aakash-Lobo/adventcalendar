# Creator guide

How to personalize the advent calendar for your partner. Everything is done
with one settings file, 24 Markdown files, and a folder of photos. You never
edit application code, and you can publish one day at a time.

- [1. Folders](#1-folders)
- [2. Start a new calendar](#2-start-a-new-calendar)
- [3. Settings: calendar.yaml](#3-settings-calendaryaml)
- [4. Writing a day](#4-writing-a-day)
- [5. Photos and audio](#5-photos-and-audio)
- [6. Games](#6-games)
- [7. Check your work](#7-check-your-work)
- [8. Preview with a simulated date](#8-preview-with-a-simulated-date)
- [9. Publish, day by day](#9-publish-day-by-day)
- [10. The recipient's account and password recovery](#10-the-recipients-account-and-password-recovery)
- [11. Reuse for another couple](#11-reuse-for-another-couple)
- [12. Messages you may see](#12-messages-you-may-see)

## 1. Folders

| Folder | What it is |
|---|---|
| `content/private/` | **Your** calendar. Gitignored in the public template; never shared. |
| `content/templates/` | Blank starting point: `calendar.yaml` and 24 empty draft days. |
| `content/templates/activities/` | Copy-and-edit templates for each kind of day (message, photo, audio, letter, and the six games). |
| `content/examples/second-couple/` | A complete made-up example ("Mira & Teo") showing every feature. Copy ideas from it. |
| `content/fixtures/` | Synthetic data for automated tests. Leave it alone. |

Your folder looks like this:

```
content/private/
  calendar.yaml
  days/01.md … days/24.md
  media/            your photos and audio files
```

## 2. Start a new calendar

1. Follow "Public template and private deployment repository" in `PLAN.md`
   to make your own **private** copy of the project, and the setup steps in
   `README.md` for Supabase and `.env.local`.
2. Copy the templates into your private folder:
   ```sh
   cp -r content/templates content/private
   rm -r content/private/activities   # the activity templates stay where they are
   mkdir content/private/media
   ```
   In Windows PowerShell: `Copy-Item -Recurse content/templates content/private`,
   then `Remove-Item -Recurse content/private/activities` and
   `New-Item -ItemType Directory content/private/media`.
3. Edit `content/private/calendar.yaml` (section 3).
4. Write days as you go (section 4). You do **not** need to finish all 24
   before launch: each day is published shortly before it unlocks.

In your private repository only, you may back up the folder with
`git add -f content/private`. Never push it to the public template.

## 3. Settings: calendar.yaml

```yaml
calendarId: our-calendar-2026   # lowercase letters, numbers, dashes; never change it after publishing
year: 2026                      # days are December 1–24 of this year
timezone: Europe/Budapest       # doors open at midnight here (any IANA name, e.g. America/Toronto)
language: en                    # used for dates, e.g. en, en-GB, en-CA
title: "Our Advent Calendar"    # shown at the top after signing in
names:
  recipient: "Their name"
  creator: "Your name"
appearance:
  theme: forest-gold            # forest-gold | ivory-gold | burgundy-gold | midnight-gold
  panelLettering:               # optional words on the two side panels
    left: "For you"
    right: "With love"
text: {}                        # optional interface wording, see below
```

**Interface text.** Any wording in the interface can be replaced under
`text:`. For example:

```yaml
text:
  openToday: "Open today's door"
  openedProgress: "{opened} of {total} doors opened"
  waitForGift: "This one is still being wrapped. Check back soon!"
  seasonComplete: "Every door is open. Merry Christmas, my love."
```

**Names.** Write `{recipient}` or `{creator}` in the `title`, the panel
lettering, or any `text:` entry, and it is replaced by the names above, e.g.
`title: "{recipient} & {creator}'s Advent"` or
`waitForGift: "{creator} is still wrapping this one."`. (Names are not
filled into day messages: write those exactly as you want them.) Nothing
personal is shown before signing in.

Other words in `{braces}` are filled in by the calendar; keep them. The full list
of keys and their default English wording is in
`src/lib/contracts/ui-text.ts`. An unknown key is reported by validation.

Never put a password or key in this file.

## 4. Writing a day

Each day is `days/NN.md`: a short header between two `---` lines, then the
message.

```md
---
day: 3
id: day-03
status: draft
title: "A small surprise"
---
The message, written as ordinary paragraphs.

Leave an empty line between paragraphs.
```

| Field | Meaning |
|---|---|
| `day` | The file's number (1–24). |
| `id` | `day-NN`. Progress is linked to it, so **never change it after publishing**. |
| `status` | `draft` while you are writing; `ready` when it may be shown. |
| `title` | Optional heading above the message. |
| `media` | Optional photo and/or audio (section 5). |
| `game` | Optional activity before the message (section 6). Leave it out for a message-only day. |

To add a photo, audio, or game, copy the matching file from
`content/templates/activities/` over the day's file, fix `day:` and `id:`,
and replace every `[[...]]` placeholder. A ready day that still contains
`[[` is rejected.

**Formatting.** Messages use a small, safe part of Markdown:

| You write | You get |
|---|---|
| an empty line | a new paragraph |
| a single line break | a line break (good for poems) |
| `**words**` | **bold** |
| `*words*` or `_words_` | *italic* |
| `# Heading` / `## Smaller heading` | a heading |
| `- item` or `1. item` | a list |
| `> words` | a quoted line |
| `---` on its own line | a small divider |
| `\*` | a literal asterisk |

HTML, links, and images written in the message are shown as plain text, never
as formatting; use `media` for photos. For a long Christmas Eve letter, start
from `activities/letter.md`.

**Drafts and ready days.** A draft may be unfinished: problems in it are
warnings, not errors. A ready day must be complete: a message, a fully filled
game if it has one, and every media file present.

A day appears to your partner only when **both** its date has arrived **and**
it has been published as ready. If its date arrives first, the drawer stays
shut and shows a gentle "still being wrapped" note (`waitForGift`); it opens as
soon as you publish it. Publishing early never opens a door before its date.

## 5. Photos and audio

Put files in `content/private/media/` (sub-folders are fine) and refer to
them by name:

```yaml
media:
  photo:
    file: snow-walk.jpg        # .jpg .jpeg .png .webp .avif
    alt: "Us in the snow"      # required: read aloud by screen readers
    caption: "Last winter"     # optional
  audio:
    file: voice-note.m4a       # .mp3 .m4a .ogg — plays only when pressed
    label: "A little voice note"
```

- Keep photos reasonably small (around 2000 px on the long side is plenty).
- Leave out `media`, `photo`, `audio`, or `caption` and nothing empty is shown.
- A missing file is reported with the day and field. On a draft it is a
  warning; a ready day with a missing file cannot be published.
- Media is uploaded to private storage. Your partner's browser receives a
  link that works for two minutes, and only once that day has opened.

## 6. Games

Every game is optional and can be skipped (except trivia with `skippable: false`); the message always follows. There
are no timers, lives, or failures. Each game also accepts an optional `title`
and `intro` (instructions; leave it out for the default wording).

Built-in illustrations, usable instead of photos: `heart-ornament`, `candle`,
`gift`, `snowflake`, `dove`, `heart-tree`, `bell`, `mistletoe`,
`winter-village`.

| Type | Template | Fields |
|---|---|---|
| Memory matching | `memory.md` | `cards`: exactly 4, each `{ file, alt }` (a photo) or `{ illustration }`. Each card appears twice. |
| Trivia | `trivia.md` | `questions`: exactly 3, each with `question`, 2–4 `options`, `answer` (position of the right option, **counting from 0**), optional `hint`. Wrong answers fade and can be tried again. `skippable: false` hides Skip to message, so the message opens only once all three are right. |
| Word puzzle | `word.md` | `phrase`: 3–10 words, shuffled for your partner to rebuild. Optional `hint`. |
| Hidden objects | `hidden.md` | `scene: winter-village` (the built-in picture; six things to find). |
| Picture puzzle | `picture.md` | Optional `photo: { file, alt }`; otherwise `illustration` (default `heart-tree`). 3×3 tiles to swap. |
| Decorate the tree | `tree.md` | No extra fields. Any arrangement of five hearts completes it, and it is saved. |
| Letter | `letter-game.md` | `body` (plain text; a blank line starts a paragraph), optional `greeting`, `signature`, and `drawing: cow` or `sweater` (a small line drawing under the text). A sealed envelope opens to the letter; the day's message follows. |
| Cassette | `cassette-game.md` | `audio: { file, label }` (.mp3, .m4a or .ogg in `media/`), optional `intro` and `tapeLabel` (max 40 characters; `""` hides either), `side` (max 12), `note`, `drawing: sweater` or `cow` (a small line drawing under the tape), and `seconds` (play only the start, fading out). The calendar's music fades out while the tape plays. Play the tape to the end, or skip; the day's message follows. |
| Jigsaw | `jigsaw-game.md` | `photo: { file, alt }` (in `media/`), optional `cols` and `rows` (2–6 each, default 4) and `rotate` (default `true`: pieces start turned; tapping a picked-up piece again turns it). Put every piece in its place the right way up, or skip; the day's message follows. |
| Photo memory | `photo-memory-game.md` | `pairs`: 4–8 photos, each `{ file, alt }` (in `media/`) with an optional `caption` shown when that pair is found. Each photo appears twice, so 6 photos make 12 cards. Turns are counted, with no limit. Find every pair, or skip; the day's message follows. |
| Loves me / loves me not | `loves-me-game.md` | Optional `petals` (5–15, default 9) and wording `lovesMe`, `lovesMeNot`, `final`. The last petal always says "loves me"; the day's message follows. |

Example:

```yaml
game:
  type: trivia
  questions:
    - question: "Where did we first meet?"
      options: ["A café", "A train", "A bookshop"]
      answer: 2
      hint: "Lots of pages."
    - question: "…"
      options: ["…", "…"]
      answer: 0
    - question: "…"
      options: ["…", "…", "…"]
      answer: 1
```

## 7. Check your work

```sh
npm run content:validate
```

Problems name the file, day, and field, for example
`days/08.md › day 8 › game.questions.0.answer: answer must be the index …`.
Errors (✗) must be fixed before anything can be published. Warnings (!) do
not block, and include:

- a draft that unlocks within 48 hours, or has already unlocked;
- unfinished parts of a draft;
- HTML in a message (it would be shown as text).

## 8. Preview with a simulated date

The preview shows your calendar exactly as your partner will see it, on the
**development** database only (`DEPLOYMENT_STAGE=development`). It uses a
separate `<calendarId>-preview` calendar, so the real calendar and its
progress are never touched.

```sh
npm run content:preview -- --day 8          # as if it were noon on December 8
npm run content:preview -- --date 2026-12-08T23:59
npm run content:preview -- --day 25         # every door unlocked
npm run content:preview -- --hide-drafts    # drafts show the waiting note instead
npm run dev                                 # then open http://localhost:3000
```

Sign in with the development test password (`TEST_RECIPIENT_PASSWORD` in
`.env.local`). Each preview starts with nothing opened; add `--keep-progress`
to keep what you opened in the previous preview. Drafts are opened in the
preview (unless `--hide-drafts`) so you can read them.

In preview, drawer locks, the countdown, and content follow the simulated
date; the date line at the top and the "Open today" shortcut follow the real
clock. When you are done, `npm run db:seed:fixtures` links the development
account back to the test calendar.

There is no preview switch on the real site: production always uses the
database's own clock.

## 9. Publish, day by day

```sh
npm run content:publish -- --dry-run    # check what would happen; writes nothing
npm run content:publish
```

Publishing goes to the Supabase project in your environment (`.env.local`,
or the production values when you publish to production). It:

1. validates the whole folder — **any error publishes nothing**;
2. publishes every `ready` day with its photos and audio;
3. stores every `draft` day only as an empty placeholder: none of your
   unfinished writing leaves your computer;
4. matches days by `id`, so opened days, revealed messages, finished games,
   and the decorated tree are all kept;
5. only adds or replaces media, never deletes it.

The daily routine: finish tomorrow's file, set `status: ready`, run
`content:validate`, optionally preview with `--day`, then `content:publish`.
Run it again whenever you fix something; repeat publication is safe.

Safety checks: publishing refuses to turn an already published day back into a
draft (which would hide it) unless you add `--allow-unpublish`, refuses a
changed `id` for a published day, and refuses the synthetic example/fixture
calendars when `DEPLOYMENT_STAGE=production`.

## 10. The recipient's account and password recovery

There is one recipient account per site, and public sign-up is disabled. After
the first publish, create it (or reset it) with:

```sh
npm run admin:recipient-password -- --calendar <calendarId>
```

This prints a new random 24-character password **once** and signs out every
device. Give it to your partner privately (in person, or a private message
you delete afterwards). Never commit it, store it in notes, or paste it into a
chat with an assistant. If it is forgotten or leaked, run the same command
again.

## 11. Reuse for another couple

Each couple gets its own private repository, Supabase project, and Vercel
site. Nothing is shared between deployments.

1. Create a new private repository from the public template (see `PLAN.md`).
2. Create a new Supabase project, apply the migrations (`npm run db:push`), and
   set the new project's values in `.env.local` and in Vercel.
3. Copy `content/templates/` to `content/private/`, choose a new
   `calendarId`, and fill in the settings and days.
4. Validate, preview, publish, and create the recipient account.

`content/examples/second-couple/` is a complete worked example: different
names, timezone, language, theme, panel lettering, interface wording, photos,
and game content, with some days ready and the rest still drafts. Try it on
the development database with
`npm run content:preview -- --dir content/examples/second-couple --day 12`.

## 12. Messages you may see

| Message | What to do |
|---|---|
| `Missing day file` | Every `01.md`–`24.md` must exist; copy a blank one from `content/templates/days/`. |
| `day is 7 but the file is 06.md` | Make `day:` match the file name. |
| `Duplicate day number` / `Duplicate id` | Each day and id appears once. |
| `A ready day needs a message` | Write the message under the second `---`, or set `status: draft`. |
| `Template placeholder [[...]] still needs replacing` | Replace or delete the line containing `[[`. |
| `Media file not found: media/…` | Check the file name and that it is inside `media/`. |
| `Not a recognised IANA timezone` | Use a name like `Europe/London` or `America/New_York`. |
| `Unknown interface text key` | Check the key against `src/lib/contracts/ui-text.ts`. |
| `already published; status: draft would hide it` | Set it back to `ready`, or add `--allow-unpublish` if you really mean to hide it. |
| `Keep the original id` | Put back the id the day was first published with. |
