# Set up your own Advent calendar

This guide takes you from nothing to a live, private Advent calendar for your partner.

You will have:

- your own copy of the code (on GitHub),
- your own database (Supabase, free),
- your own website (Vercel, free).

Nothing is shared with anyone else's calendar. You never edit app code. You only edit one settings file and 24 small text files, one per day.

> **Timing:** each door opens at midnight in your timezone. Past days open as soon as they are published. If you start in December, finish and publish every day up to today **before** you give your partner the password.

---

## Step 0. Install what you need

1. Install **Node.js 24** from https://nodejs.org (choose version 24, not 22 or 25).
   Close and reopen the terminal, then run `node -v`. It must print `v24.something`. If it prints an older version, uninstall that one and install 24.
2. Install **Git** from https://git-scm.com.
3. Make free accounts at:
   - https://github.com
   - https://supabase.com
   - https://vercel.com (you can sign in with GitHub)
4. Install a text editor, for example VS Code.

Use **PowerShell** on Windows or **Terminal** on a Mac. Every command below is run from inside the project folder.

> **About `'--'` in commands:** some commands below contain `'--'` with quote marks, for example `npm run content:publish '--' --dry-run`. Type it exactly like that, with the quotes. In PowerShell a plain `--` can be swallowed, and the command then fails or ignores its options.

---

## Step 1. Get your own copy of the code

1. On GitHub, open `Chinmoy-04/adventcalendar` and click **Fork**.
2. Download your fork and install everything:

   ```
   git clone https://github.com/<your-github-name>/adventcalendar.git
   cd adventcalendar
   npm ci
   ```

3. Later, to get fixes from the original: click **Sync fork** on your fork's GitHub page, then run `git pull`.

Your messages and photos stay on your computer only. They are never uploaded to GitHub.

**Only if you want your messages and photos backed up in Git:** use a private repo instead. A fork of a public repo can't be made private, so don't use Fork for this:

1. Create an **empty private** repository on GitHub.
2. Clone the original repo, then point it at yours:

   ```
   git clone https://github.com/Chinmoy-04/adventcalendar.git
   cd adventcalendar
   git remote rename origin upstream
   git remote add origin https://github.com/<your-github-name>/<private-repo>.git
   git push -u origin main
   npm ci
   ```

3. Back up your content with `git add -f content/private`. Get fixes with `git pull upstream main`.

In Step 8, you connect Vercel to whichever repo you made.

---

## Step 2. Create the database (Supabase)

1. On supabase.com, click **New project**.
2. Choose the region closest to you.
3. Write down the **database password** it asks you to set. You need it in Step 3.
4. Wait for the project to finish setting up.
5. Go to **Authentication → Sign In / Providers**.
   Turn **off** "Allow new users to sign up". This is important: only your partner's account should ever exist.
6. Go to **Project Settings → API Keys** and copy these three things:
   - **Project URL**, which looks like `https://abcdefgh.supabase.co`. The part before `.supabase.co` (here `abcdefgh`) is your **project ref**.
   - **Publishable key**: starts with `sb_publishable_`.
   - **Secret key**: starts with `sb_secret_`. Treat it like a password.

   Copy each key with the **copy button** next to it. The secret key is shown hidden (`••••`), and copying that hidden text gives a broken key.
   If you only see a "Legacy API keys" tab, use `anon` as the publishable key and `service_role` as the secret key.

---

## Step 3. Connect your computer to the database

1. Make your private settings file:

   Windows:
   ```
   Copy-Item .env.example .env.local
   ```
   Mac:
   ```
   cp .env.example .env.local
   ```

2. Open `.env.local` in your editor and fill it in:

   ```
   SUPABASE_URL=https://<project-ref>.supabase.co
   SUPABASE_PUBLISHABLE_KEY=<publishable key>
   SUPABASE_SECRET_KEY=<secret key>
   RECIPIENT_ACCOUNT_EMAIL=partner@example.com
   DEPLOYMENT_STAGE=production
   APP_ORIGIN=http://localhost:3000
   ```

   - Paste each value right after the `=`, with no spaces and no quote marks.
   - All three values must come from the **same** Supabase project.
   - `RECIPIENT_ACCOUNT_EMAIL` is only an internal login name. No email is ever sent to it. Your partner only types a password.
   - Leave `APP_ORIGIN` as it is. It's for testing on your computer (Step 7b). The live site's address goes in Vercel in Step 8.
   - This file is already excluded from Git. Never share it.
   - This file decides which database your commands write to. See "Which database does my content go to?" near the end.

3. Create the database tables:

   ```
   npx supabase login
   npx supabase link --project-ref <project-ref>
   npm run db:push
   ```

   - `login` opens your browser to sign in to Supabase.
   - `link` asks for the database password from Step 2.
   - `db:push` creates everything the calendar needs.

---

## Step 4. Fill in the calendar settings

1. Make your private content folder from the blank templates:

   Windows:
   ```
   Copy-Item -Recurse content/templates content/private
   Remove-Item -Recurse content/private/activities
   New-Item -ItemType Directory content/private/media
   ```
   Mac:
   ```
   cp -r content/templates content/private
   rm -r content/private/activities
   mkdir content/private/media
   ```

2. Open `content/private/calendar.yaml` and change it:

   ```yaml
   calendarId: alex-sam-2026
   year: 2026
   timezone: Europe/London
   language: en-GB
   title: "{recipient}'s Advent Calendar"
   names:
     recipient: "Sam"
     creator: "Alex"
   appearance:
     theme: burgundy-gold
     panelLettering:
       left: "For you"
       right: "With love"
   text: {}
   ```

   What each line means:

   | Setting | What to put |
   |---|---|
   | `calendarId` | A short name: lowercase letters, numbers and dashes only. **Never change it after publishing.** |
   | `year` | The year. Days are 1–24 December of this year. |
   | `timezone` | Where you live, e.g. `Europe/London`, `America/New_York`, `Asia/Kolkata`. Doors open at midnight here. |
   | `language` | Used for dates, e.g. `en`, `en-GB`, `en-US`. |
   | `title` | Shown at the top after signing in. |
   | `names` | Your partner's name (`recipient`) and yours (`creator`). |
   | `theme` | The starting colour: `forest-gold`, `ivory-gold`, `burgundy-gold` or `midnight-gold`. Your partner can switch colours in Sound & settings. |
   | `panelLettering` | Optional words on the two side panels of the cabinet. Use `""` for none. |
   | `text` | Optional changes to the app's wording (see below). Leave as `{}` if you don't need any. |

   `{recipient}` and `{creator}` are replaced with the names. This works in the title, the panel words and `text:`, but **not** in day messages.

3. Optional: change the app's wording, for example:

   ```yaml
   text:
     openToday: "Open today's door"
     waitForGift: "{creator} is still wrapping this one."
     seasonComplete: "Every door is open. Merry Christmas, my love."
   ```

   The full list of wording you can change is in `src/lib/contracts/ui-text.ts`.

---

## Step 5. Write the days

There is one file per day: `content/private/days/01.md` up to `24.md`. All 24 files must exist, but you only need to finish each day shortly before it opens.

### A simple message day

```md
---
day: 1
id: day-01
status: ready
title: "Optional title"
---
Your message goes here, written normally.

Leave an empty line between paragraphs.
```

Rules:

- `day` must match the file number (`01.md` has `day: 1`).
- `id` is `day-01`, `day-02` and so on. **Never change it after publishing.**
- `status: draft` means not finished. It is never uploaded.
- `status: ready` means finished. It is uploaded when you publish.
- `title` is optional. Delete the line if you don't want one.

### How a game is linked to a day

There is no separate list that links games to days. **The day's own file decides what that day shows.** A game is added to a day by putting a `game:` block in the top part of that day's file, between the two `---` lines.

So, to put a trivia game on Day 5, the game goes inside `content/private/days/05.md`:

```md
---
day: 5
id: day-05
status: ready
title: "How well do you know us?"
game:
  type: trivia
  questions:
    - question: "Where did we first meet?"
      options: ["At a café", "At university", "At a party"]
      answer: 1
    - question: "What was our first film together?"
      options: ["Elf", "Love Actually"]
      answer: 0
    - question: "What's my favourite Christmas food?"
      options: ["Mince pies", "Roast potatoes", "Chocolate"]
      answer: 2
      hint: "It's sweet."
---
Well done! Here's today's message, written as normal paragraphs.
```

When Day 5 opens, your partner plays the game first. The message under the second `---` shows after the game is finished (or skipped).

Rules:

- **One game per day.** Each day file can have at most one `game:` block.
- A day without a `game:` block is just a message.
- `type:` says which game it is (see the table below).
- Indentation matters. Use spaces, not tabs, and keep the lines lined up exactly as in the templates.
- `answer` counts from 0: `0` is the first option, `1` the second, `2` the third.

### The easy way: copy a template

You don't have to type the `game:` block yourself. Every game has a ready-made file in `content/templates/activities/`.

1. Choose a game from the table below.
2. Copy its template file over the day's file. For example, for a jigsaw on Day 8:

   Windows:
   ```
   Copy-Item content/templates/activities/jigsaw-game.md content/private/days/08.md
   ```
   Mac:
   ```
   cp content/templates/activities/jigsaw-game.md content/private/days/08.md
   ```

3. Open `content/private/days/08.md` and change `day:` and `id:` to match the file: `day: 8` and `id: day-08`. (The templates all say day 1 or 2.)
4. Replace **every** `[[...]]` with your own words. A day that still contains `[[` can't be published.
5. Lines starting with `#` are optional settings. Remove the `#` to turn one on, or leave it to keep the default.
6. Write the message under the second `---`.
7. If the game uses a photo or audio file, put the file in `content/private/media/` (see below).
8. Set `status: ready` when the day is finished.

### All days and games

| Template | `type:` | What the day shows | Needs your files? |
|---|---|---|---|
| `message.md` | (no game) | A message only | No |
| `message-photo.md` | (no game) | A message with a photo and optional caption | 1 photo |
| `message-audio.md` | (no game) | A message with a voice note or song | 1 audio file |
| `letter.md` | (no game) | A long letter with headings (good for Christmas Eve) | No |
| `letter-game.md` | `letter` | A sealed envelope that opens to a short letter, then the message | No |
| `memory.md` | `memory` | Memory matching: four pairs of cards | Up to 4 photos (or built-in pictures) |
| `trivia.md` | `trivia` | Three multiple-choice questions about you two | No |
| `word.md` | `word` | Put the words of a short phrase back in order | No |
| `hidden.md` | `hidden` | Find six things hidden in a snowy village picture | No |
| `picture.md` | `picture` | A 3×3 sliding picture puzzle | 1 photo (optional) |
| `tree.md` | `tree` | Decorate a tree with five heart ornaments | No |
| `cassette-game.md` | `cassette` | A retro tape player that plays one recording, then the message | 1 audio file |
| `jigsaw-game.md` | `jigsaw` | A photo cut into jigsaw pieces to put back together | 1 photo |
| `loves-me-game.md` | `loves-me` | Pick daisy petals; the last petal always says "loves me" | No |
| `photo-memory-game.md` | `photo-memory` | Memory matching with 4–8 of your own photos | 4–8 photos |
| `love-calculator-game.md` | `love-calculator` | Two names and very serious "science" that lands on your score | No |
| `spin-wheel-game.md` | `spin-wheel` | A "random" wheel that lands on your slices in order | No |
| `love-quiz-game.md` | `love-quiz` | Funny and romantic questions where "No" can't be chosen | No |
| `newspaper-game.md` | `newspaper` | A special-edition newspaper with a stop-press note inside | 1 photo (optional) |
| `escape-room-game.md` | `escape-room` | Riddles in a cozy room that give the door code | No |
| `tarot-game.md` | `tarot` | A fortune-teller whose cards come out in your order | No |
| `bouquet-game.md` | `bouquet` | Flowers whose tags carry your messages | No |
| `crossword-game.md` | `crossword` | A crossword whose answers make a sentence | No |
| `fortune-cookies-game.md` | `fortune-cookies` | A jar of cookies with your fortunes in order | No |
| `whack-a-mole-game.md` | `whack-a-mole` | Your photos pop up; bop each one for its message | 3–9 photos |
| `password-vault-game.md` | `password-vault` | Answer each lock and a password to open a vault | No |

### Photos and audio

1. Put the file in `content/private/media/`, for example `content/private/media/beach.jpg`.
2. In the day file, write **only the file name**, not the folder:

   ```yaml
   photo:
     file: "beach.jpg"
     alt: "Us on the beach in Goa"
   ```

3. `alt` is a short description of the photo for screen readers. It's required.
4. Allowed types:
   - Photos: `.jpg`, `.jpeg`, `.png`, `.webp` or `.avif`.
   - Audio: `.mp3`, `.m4a` or `.ogg`.
5. Write the file name exactly as it is in the folder. Simple names without spaces, like `beach.jpg`, are easiest.

A day can have a game **and** a photo or audio clip under `media:` at the same time. If you want that, copy the `media:` lines from `message-photo.md` or `message-audio.md` into the game day's file, above the second `---`.

### Built-in pictures and drawings

Some games can use pictures that are built into the app, so you don't need files:

- **Built-in pictures** for `memory` and `picture`: `heart-ornament`, `candle`, `gift`, `snowflake`, `dove`, `heart-tree`, `bell`, `mistletoe`, `winter-village`. Use them as `illustration: candle` instead of a photo.
- **Drawings** for `letter` and `cassette`: `drawing: cow`, `drawing: sweater` or `drawing: capybara` adds a small drawing. These are drawn by the app's code, so there is no image file to add or find. Just write the line, or leave it out for no drawing.

### Skipping

- Every game has a Skip button, and the day's message always shows afterwards.
- Exception: in a trivia day you can add `skippable: false` under `type: trivia`. Then there is no Skip button, and the message opens only when all three answers are right. Wrong answers can be tried again.

### Check before you publish

Run `npm run content:validate`. If a game is set up wrong (missing field, wrong number of questions, file not found), it tells you which day and which line to fix.

More help:

- `content/examples/second-couple/days/` has a complete made-up example of many kinds of days. Copy ideas from it.
- `docs/GAMES-AND-MEDIA-GUIDE.md` explains every game and media setting with examples, and how to change a published day.
- `docs/CREATOR-GUIDE.md` is the short reference for all settings.

---

## Step 6. Check and publish your content

1. Check for mistakes:

   ```
   npm run content:validate
   ```

   - **✗ errors** must be fixed. Each one tells you the file, the day and what's wrong.
   - **! warnings** don't stop publishing (for example "this draft opens soon").

2. See what would be uploaded, without changing anything:

   ```
   npm run content:publish '--' --dry-run
   ```

3. Upload for real:

   ```
   npm run content:publish
   ```

   It should end without errors. The **first** publish also creates your calendar in the database. You need that before Step 7.

What publishing does:

- Uploads every `ready` day with its photos and audio.
- Uploads `draft` days only as empty placeholders, so unfinished writing stays on your computer.
- Keeps your partner's progress (opened drawers, finished games).
- Is safe to run as many times as you like.
- If there is any error, nothing is uploaded.

---

## Step 7. Create your partner's password

**Before you start:** you must have published at least once (Step 6). The password is linked to your calendar, and the calendar only exists in the database after publishing.

1. Open `content/private/calendar.yaml` and look at the `calendarId` line, for example `calendarId: alex-sam-2026`.
2. Run this, with **your** calendarId at the end:

   ```
   npm run admin:recipient-password '--' --calendar alex-sam-2026
   ```

   Type the `'--'` with the quote marks. If the command still fails with `Pass --calendar`, run the script directly instead:

   ```
   npx tsx scripts/recipient-password.ts --calendar alex-sam-2026
   ```

3. It prints a random 24-character password **once**. Copy it straight away.

About the password:

- Give it to your partner privately: in person, or in a message you delete afterwards.
- Don't save it in notes or paste it into any chat.
- If it's forgotten or leaked, run the same command again. It creates a new password and signs out every device.
- It's safe to run the command again after an error. It finds the account and sets it up properly.

If this step fails, see "Common error messages" at the end: `Pass --calendar`, `This endpoint requires a valid Bearer token`, and `recipients_calendar_id_fkey` are all explained there.

---

## Step 7b. Optional: test on your own computer

You can run the calendar on your own computer before (or instead of) checking the live site. This is called the **dev server**.

### Start it

1. Make sure `.env.local` has `APP_ORIGIN=http://localhost:3000`. Keep it like this, even after the site is online: the live site's address goes only in Vercel.
2. In the project folder, run:

   ```
   npm run dev
   ```

3. Wait until it prints `Ready`, then open **http://localhost:3000** in your browser.
4. To stop it, click in the terminal and press **Ctrl + C**.

The first page load can take a few seconds while it prepares. Later pages are faster.

### Things you can check without signing in

These two pages only work on the dev server (they show "not found" on the live site). They use made-up sample content, not yours:

| Address | What it shows |
|---|---|
| http://localhost:3000/dev/fixtures | Sample days and games, and all four colour themes |
| http://localhost:3000/dev/extra-games | Samples of all sixteen extra games (letter, cassette, jigsaw, newspaper, crossword and the rest) |

They're useful for seeing what each game looks like before you write your own.

### Check your own calendar

1. Open http://localhost:3000 and sign in with the password from Step 7.
2. You see your real calendar, with the days you've published.
3. To see a change: edit the day file, run `npm run content:publish`, then reload the page. You don't need to restart the dev server.
4. If you change `.env.local`, stop the dev server (Ctrl + C) and start it again.

> **Careful:** the dev server uses the **same database** as the live site. If you open a drawer or finish a game here, it counts as opened for your partner too. Test before you give your partner the password, then run Step 7 again so they get a fresh one.

Remember that sign-in allows only 5 attempts every 15 minutes, on your computer and the live site together.

### If something goes wrong

| Problem | What to do |
|---|---|
| `Missing or invalid server environment variables` | A value in `.env.local` is empty or mistyped. Fix it and restart the dev server. |
| Sign-in fails on localhost | Make sure `.env.local` has `APP_ORIGIN=http://localhost:3000` exactly, then restart. |
| It says `Port 3000 is in use` and opens on 3001 instead | Another dev server is already running, and sign-in won't work on 3001. Stop the other one (Ctrl + C in its terminal), then start again. |
| `npm` is not recognised | Node.js isn't installed or the terminal was open before installing it. Reopen the terminal. |

---

## Step 8. Put the website online (Vercel)

1. On vercel.com, click **Add New → Project**.
2. Import your repo from Step 1. If it's private, allow Vercel's GitHub app to access it.
3. Leave **Framework Preset** as **Next.js** and don't change the build settings.
4. Look at the **Project Name** field on the same page. Your site address will be `https://<project-name>.vercel.app`. For example, project name `our-advent` gives `https://our-advent.vercel.app`. Write it down: you need it for `APP_ORIGIN` below.
5. Open **Environment Variables** and add **all six** before you click Deploy. The build fails without them. Use the same values as your `.env.local`, except `APP_ORIGIN`:

   | Name | Value |
   |---|---|
   | `SUPABASE_URL` | your project URL |
   | `SUPABASE_PUBLISHABLE_KEY` | your publishable key |
   | `SUPABASE_SECRET_KEY` | your secret key |
   | `RECIPIENT_ACCOUNT_EMAIL` | the same address as in `.env.local` |
   | `DEPLOYMENT_STAGE` | `production` |
   | `APP_ORIGIN` | your website address from point 4, e.g. `https://our-advent.vercel.app` |

   `APP_ORIGIN` must be a full address: it starts with `https://`, has no `/` at the end, and has no spaces. `our-advent.vercel.app` without `https://` doesn't work.

   If you add the variables later under **Settings → Environment Variables**, tick **Production** (and **Preview**, if you also want test deployments to work).
6. Click **Deploy** and wait for it to finish.
7. Look at your real website address in Vercel. If it's different from what you put in `APP_ORIGIN`:
   1. Change `APP_ORIGIN` in Vercel to the exact address. Use `https://`, and don't put a `/` at the end.
   2. Go to **Deployments**, open the menu on the latest deployment, and click **Redeploy**.
   3. Leave `.env.local` as it is: there, `APP_ORIGIN` stays `http://localhost:3000` for the dev server (Step 7b).
8. Optional: in **Settings → Functions**, pick the region closest to your Supabase region. This makes the site a little faster.

> **If sign-in doesn't work on the live site,** `APP_ORIGIN` almost always doesn't exactly match the address in the browser.

---

## Step 9. Test before sharing

1. Open your website **signed out**. You should only see the sign-in page, with nothing personal on it.
2. Sign in with the password from Step 7. Check that:
   - the cabinet opens,
   - today's drawer and every earlier published drawer open,
   - future drawers stay locked.
3. Try it on a phone as well as a computer.
4. When you're happy, run Step 7 again so your partner gets a fresh password nobody else has seen.

Sign-in allows only 5 attempts every 15 minutes, so don't test it over and over.

---

## Step 10. Every day after launch

1. Finish tomorrow's file and set `status: ready`.
2. Run:

   ```
   npm run content:validate
   npm run content:publish
   ```

That's all. You **don't** need to touch Vercel or redeploy the website. Doors open by the database's clock, so changing a phone's date can't open future days.

---

## Which database does my content go to?

`npm run content:validate` doesn't use a database. It only checks the files on your computer.

`npm run content:publish` and `npm run admin:recipient-password` do use a database. They choose it like this:

1. They read the settings file in the **folder you run them from**: `.env.local`.
2. `SUPABASE_URL` in that file says which Supabase project to write to. `SUPABASE_SECRET_KEY` gives permission to write there.
3. `calendarId` in `content/private/calendar.yaml` says which calendar inside that database to update.

The last line of a publish tells you where it went:

```
✓ Published … → alex-sam-2026 on abcdefgh.supabase.co (production)
```

`abcdefgh.supabase.co` is the database, `alex-sam-2026` is the calendar, and `(production)` is the `DEPLOYMENT_STAGE` from the settings file. Run `npm run content:publish '--' --dry-run` first to see that line without writing anything.

`DEPLOYMENT_STAGE` does **not** choose the database. It's only a safety setting: `production` blocks test-only commands.

With the setup in this guide, you have **one** database. Your computer and the live site both use it, so there's nothing to switch.

---

## Optional: separate test and live databases

If you want to try things out without touching the database your partner uses, you can have two Supabase projects:

- a **dev** (test) database, used by your computer and the dev server,
- a **prod** (live) database, used by the website your partner opens.

You switch between them by running a different command, not by editing files each time.

### How it fits together

| | Dev (test) database | Prod (live) database |
|---|---|---|
| Settings file | `.env.local` | `.env.prod.local` |
| `DEPLOYMENT_STAGE` | `development` | `production` |
| Publish content | `npm run content:publish` | `npm run prod:content:publish` |
| Create the password | `npm run admin:recipient-password '--' --calendar <id>` | `npm run prod:admin:recipient-password '--' --calendar <id>` |
| Used by | `npm run dev` (http://localhost:3000) | the Vercel website |

The `prod:` commands read **only** `.env.prod.local`. If a value is missing there, they stop with an error instead of falling back to the dev database. Both settings files are excluded from Git.

### Set it up

1. **Create a second Supabase project** for testing (Step 2 again). Turn off "Allow new users to sign up" there too.
2. **Move your live settings into `.env.prod.local`.**
   - Windows: `Copy-Item .env.local .env.prod.local`
   - Mac: `cp .env.local .env.prod.local`

   Open `.env.prod.local` and make sure it has your **live** project's `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` and `SUPABASE_SECRET_KEY`, plus `RECIPIENT_ACCOUNT_EMAIL` and `DEPLOYMENT_STAGE=production`. Remove the `APP_ORIGIN` line; the live address only goes in Vercel.
3. **Point `.env.local` at the test project.** Replace the three Supabase values with the **test** project's values and set `DEPLOYMENT_STAGE=development`. Keep `APP_ORIGIN=http://localhost:3000`.
4. **Create the tables in the test database.** `npx supabase link` connects the Supabase tool to one project at a time. Link it to the test project:

   ```
   npx supabase link --project-ref <test-project-ref>
   npm run db:push
   ```

5. **Keep the live database's tables up to date without relinking.** When you get new fixes from the original project, apply them to the live database with:

   ```
   npx supabase db push --remote=<live-project-ref> --dry-run
   npx supabase db push --remote=<live-project-ref>
   ```

6. **Publish and create a password in each.** Each database has its own calendar and its own password:

   ```
   npm run content:publish
   npm run admin:recipient-password '--' --calendar <your calendarId>
   ```
   ```
   npm run prod:content:publish
   npm run prod:admin:recipient-password '--' --calendar <your calendarId>
   ```

7. **Leave Vercel as it is.** Its environment variables (Step 8) must keep the **live** project's values and `DEPLOYMENT_STAGE=production`.

### Your daily routine with two databases

1. Edit the day file.
2. `npm run content:validate`
3. `npm run content:publish` → check it on http://localhost:3000 (`npm run dev`).
4. When you're happy: `npm run prod:content:publish` → it's on the live site.

### Extras the test database allows

These only work when `DEPLOYMENT_STAGE=development`:

- **Save a test password** into `.env.local` so you don't have to keep it elsewhere:

  ```
  npm run admin:recipient-password '--' --calendar <your calendarId> --save-test-password
  ```

  It's written to the `TEST_RECIPIENT_PASSWORD` line. Open `.env.local` to read it.
- **Preview a future day** as if it were already that date:

  ```
  npm run content:preview '--' --day 12
  ```

  Then run `npm run dev` and sign in with the test password. The preview loads your days into a separate `<calendarId>-preview` calendar and switches the test account over to it. Your real calendar isn't changed. Use `--day 25` to see every day unlocked.

  When you're finished, switch the test account back to your normal calendar. This also makes a new test password:

  ```
  npm run admin:recipient-password '--' --calendar <your calendarId> --save-test-password
  ```

### Mistakes to avoid

- Before publishing, check the last line of a `--dry-run`. The database address (`….supabase.co`) and `(development)` or `(production)` show where it will go.
- Never put `TEST_RECIPIENT_PASSWORD` in `.env.prod.local` or in Vercel.
- Opening drawers on the test site doesn't affect the live site, and the other way round. Each database keeps its own progress.

---

## Keep it safe

- Never share or commit `.env.local`, the secret key, or your partner's password.
- `content/private/` is never uploaded to GitHub. Only back it up (`git add -f content/private`) in a **private** repo, never in a fork.
- Never change `calendarId` or a published day's `id`, because your partner's progress is linked to them.

---

## Common error messages

| Message | What to do |
|---|---|
| `Missing day file` | All files `01.md` to `24.md` must exist. Copy a blank one from `content/templates/days/`. |
| `day is 7 but the file is 06.md` | Make `day:` match the file number. |
| `A ready day needs a message` | Write the message under the second `---`, or set `status: draft`. |
| `Template placeholder [[...]] still needs replacing` | Replace or delete the line containing `[[`. |
| `Media file not found` | Check the file name, and that the file is inside `content/private/media/`. |
| `Not a recognised IANA timezone` | Use a name like `Europe/London` or `America/New_York`. |
| `already published; status: draft would hide it` | Set the day back to `ready`. |
| `Keep the original id` | Put back the `id` the day was first published with. |
| `AuthApiError: This endpoint requires a valid Bearer token` | `SUPABASE_SECRET_KEY` in `.env.local` is wrong. In Supabase, open **Project Settings → API Keys**, click the copy button next to the **secret** key (not the publishable one, and not the hidden `••••` text), and paste the whole key with no quotes or spaces. Check that `SUPABASE_URL` is from the same project. |
| `Error: Pass --calendar <calendarId>` | The `--` before `--calendar` was swallowed. Type it with quotes, `'--'`, or use `npx tsx scripts/recipient-password.ts --calendar <your calendarId>` (Step 7). |
| `violates foreign key constraint "recipients_calendar_id_fkey"` | Your calendar isn't in the database yet. Run `npm run content:publish` (Step 6) first, and check that the name after `--calendar` is exactly the `calendarId` in `calendar.yaml`. Then run the password command again. |
| `Missing environment variable ...` | That line in `.env.local` is missing or empty. Fill it in (Step 3). |
| Vercel build fails: `Missing or invalid server environment variables: APP_ORIGIN` (or another name) | That variable is missing in Vercel, or it's not a full address. In Vercel, open **Settings → Environment Variables** and add or fix it for **Production**. `APP_ORIGIN` must look like `https://your-project.vercel.app`. Then open **Deployments → ⋯ → Redeploy**. |
| Sign-in fails on the live site | Make `APP_ORIGIN` in Vercel exactly match the site address, then redeploy. |
