# Private Christmas Advent Calendar

A password-protected 24-day advent calendar that one creator personalizes for their partner through a small settings file and numbered Markdown messages. One deployment per couple.

- **Specification:** [PLAN.md](PLAN.md) (phases, status table, acceptance tests)
- **Product decisions:** [PRODUCT.md](PRODUCT.md)
- **Agent rules (Claude Code and Codex):** [AGENTS.md](AGENTS.md)

## Requirements

- Node.js 24 (developed on 24.18.0; see `.nvmrc`)
- npm (the committed `package-lock.json` is the only lockfile)

## Setup

```sh
npm ci
npx playwright install chromium   # once, for browser tests
cp .env.example .env.local        # fill in locally, never commit
```

### Development database (Supabase)

Use a **separate** Supabase project for development; production gets its own project later.

1. Create a Supabase project (Frankfurt region). Under Authentication → Sign In / Providers, turn off **Allow new users to sign up**.
2. Put its URL, publishable key, and secret key in `.env.local`. Set `DEPLOYMENT_STAGE=development` and a placeholder `RECIPIENT_ACCOUNT_EMAIL` (e.g. `recipient@example.com`).
3. Link and migrate:
   ```sh
   npx supabase login
   npx supabase link --project-ref <project-ref>
   npm run db:push
   ```
4. Seed the synthetic calendar and create the test recipient (the password is written to `.env.local`, never printed):
   ```sh
   npm run db:seed:fixtures
   npm run admin:recipient-password -- --calendar fixture-calendar-2026 --save-test-password
   ```

### Production database (Supabase)

Production is a separate Supabase project. Its values live in `.env.prod.local` (gitignored; Next.js never loads it), never in `.env.local`, so the development setup and CLI link stay untouched.

1. Create the project, turn off **Allow new users to sign up**, and fill in `.env.prod.local` with `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, `RECIPIENT_ACCOUNT_EMAIL`, and `DEPLOYMENT_STAGE=production` (never `TEST_RECIPIENT_PASSWORD`).
2. Apply migrations without relinking: `npx supabase db push --remote=<prod-ref> --dry-run`, then again without `--dry-run`.
3. Use the `prod:` scripts, which load `.env.prod.local` and do **not** merge `.env.local` (a missing value fails instead of falling back to development):
   ```sh
   npm run prod:content:publish -- --dry-run
   npm run prod:content:publish
   npm run prod:admin:recipient-password -- --calendar <calendarId>
   ```

### Recipient account and password recovery

There is exactly one recipient account per deployment; public sign-up is disabled. To create it, or to recover access (forgotten or leaked password), run against the intended project:

```sh
npm run admin:recipient-password -- --calendar <calendarId>
```

This sets a new random 24-character password, links the account to the calendar, and **revokes every existing session on every device**. The password is shown once in your terminal: deliver it privately, and never commit it, paste it into chat, or store it in notes.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Development server at http://localhost:3000 |
| `npm run build` | Production build |
| `npm run start` | Serve the production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript, no output |
| `npm test` | Unit tests (Vitest) |
| `npm run test:e2e` | Browser tests (Playwright) against the production build — run `npm run build` first. Login tests need `TEST_RECIPIENT_PASSWORD`; the daily-flow, scene, and games tests run last, in that order, and temporarily link the test recipient to synthetic calendars (screenshots go to `test-results/scene/` and `test-results/games/`) |
| `npm run test:integration` | Access-control tests against the **development** Supabase project (creates and removes temporary users/calendars) |
| `npm run db:push` | Apply `supabase/migrations/` to the linked Supabase project |
| `npm run db:seed:fixtures` | Load the synthetic fixture calendar (development projects only) |
| `npm run admin:recipient-password` | Create the recipient account or reset its password and revoke all sessions |
| `npm run content:validate` | Validate `content/private/`; add `-- --dir <folder>` for another folder |
| `npm run content:preview` | Load content into a separate preview calendar on the **development** database with a simulated date (`-- --day 8`, `--date`, `--hide-drafts`, `--dir`) |
| `npm run content:publish` | Validate, then publish ready days and their media to the configured project; drafts become empty placeholders (`-- --dry-run`, `--dir`, `--allow-unpublish`) |
| `npm run check` | Typecheck, lint, unit tests, fixture and example validation, and production build |

## Content folders

| Folder | Committed | Purpose |
|---|---|---|
| `content/fixtures/` | yes | Clearly labelled **synthetic** data for development and tests. Covers short/long messages, a photo, a draft slot, and all six game types. |
| `content/templates/` | yes | Blank 24-slot draft template to copy from, plus `activities/` templates for every kind of day. |
| `content/examples/second-couple/` | yes | A complete **synthetic** example for a second fictional couple, used by tests. |
| `content/private/` | **no** (gitignored) | The real calendar: `calendar.yaml`, `days/01.md`–`24.md`, `media/`. |

A day file is Markdown with YAML front matter:

```md
---
day: 1
id: day-01
status: ready        # draft | ready — only ready days can be published
title: Optional title
# media:  { photo: { file, alt, caption? }, audio: { file, label } }
# game:   { type: memory | trivia | word | hidden | picture | tree, ... }
---
The message, as ordinary paragraphs.
```

The schemas live in `src/lib/contracts/`. The **[creator guide](docs/CREATOR-GUIDE.md)** explains every field, the Markdown that messages may use, previewing, and day-by-day publishing.

## Development fixture viewer

`npm run dev`, then open http://localhost:3000/dev/fixtures to browse the synthetic fixtures and preview the four theme colourways. The route returns 404 in any production build and never reads `content/private/`.

## Environment variables

Listed with explanations in [.env.example](.env.example). All are server-only; none uses the `NEXT_PUBLIC_` prefix. `SUPABASE_SECRET_KEY` is used only by the setup scripts, never by request handlers.

## Security model (summary)

- Tables live in a `private` schema the Data API does not expose; RLS is on with no policies.
- The server calls database functions with the recipient's JWT. Each function re-checks the seven-day application session and compares unlock times with database time, so a device clock change cannot unlock anything.
- A day's content is returned only when its unlock time has passed **and** it is published (`status: ready`); otherwise only its number, unlock time, and state.
- Games: a completed activity is saved immediately (the tree also saves its five ornament positions, returned with the day so replays and other devices start from it). Play again and Skip never downgrade a completion.
- Progress writes apply the same day rules and are atomic and idempotent: first timestamps win, and a completed activity is never downgraded by a later skip or stale device. The browser marks a drawer opened only after the server confirms it.
- Media lives in the private `calendar-media` bucket; signed URLs last 120 seconds and the storage policy re-checks the day.
- Login: password only, generic errors, 5 attempts per 15 minutes per client IP (stored as a hash), HttpOnly SameSite=Lax cookies (Secure on HTTPS), origin-checked mutations, sign out here or everywhere.

## Source layout

```
src/app/            Next.js routes (App Router)
src/app/calendar/games/  The six mini games (one lazy-loaded engine each) and their shared host
src/lib/games/      Pure game rules (shuffles, swap puzzle, word checks, tree outline)
src/app/dev/        Development-only routes (404 in production)
src/lib/contracts/  Shared types and Zod schemas: settings, days, games, themes, progress, sessions, UI text
src/lib/content/    Content parsing and validation (pure; usable by scripts and tests)
src/server/         Server-only modules (import "server-only"): env, Supabase clients, authorization layer
src/app/api/        Route handlers: auth login/logout, calendar status, day content, media URLs, progress, intro
src/proxy.ts        Session refresh and no-store headers for private paths
supabase/migrations/ Database schema, access functions, and storage policy
src/styles/         Shared design tokens and the four theme colourways
scripts/            CLI scripts (content:validate/preview/publish, db:seed:fixtures, admin:recipient-password)
tests/unit/         Vitest
tests/integration/  Vitest against the development Supabase project
tests/e2e/          Playwright
```
