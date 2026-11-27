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
cp .env.example .env.local        # from Phase 2; fill in locally, never commit
```

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Development server at http://localhost:3000 |
| `npm run build` | Production build |
| `npm run start` | Serve the production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript, no output |
| `npm test` | Unit tests (Vitest) |
| `npm run test:e2e` | Browser tests (Playwright) against the production build — run `npm run build` first |
| `npm run content:validate` | Validate `content/private/`; add `-- --dir <folder>` for another folder |
| `npm run check` | Typecheck, lint, unit tests, fixture validation, and production build |

## Content folders

| Folder | Committed | Purpose |
|---|---|---|
| `content/fixtures/` | yes | Clearly labelled **synthetic** data for development and tests. Covers short/long messages, a photo, a draft slot, and all six game types. |
| `content/templates/` | yes | Blank 24-slot draft template to copy from. |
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

The schemas live in `src/lib/contracts/`. A full creator guide arrives in Phase 6.

## Development fixture viewer

`npm run dev`, then open http://localhost:3000/dev/fixtures to browse the synthetic fixtures and preview the four theme colourways. The route returns 404 in any production build and never reads `content/private/`.

## Environment variables

Listed with explanations in [.env.example](.env.example). All are server-only; none uses the `NEXT_PUBLIC_` prefix. They are first needed in Phase 2.

## Source layout

```
src/app/            Next.js routes (App Router)
src/app/dev/        Development-only routes (404 in production)
src/lib/contracts/  Shared types and Zod schemas: settings, days, games, themes, progress, sessions, UI text
src/lib/content/    Content parsing and validation (pure; usable by scripts and tests)
src/server/         Server-only modules (import "server-only")
src/styles/         Shared design tokens and the four theme colourways
scripts/            CLI scripts (content:validate)
tests/unit/         Vitest
tests/e2e/          Playwright
```
