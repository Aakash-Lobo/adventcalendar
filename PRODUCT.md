# Customizable Christmas Advent Calendar

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Next.js App Router, React, TypeScript, CSS Modules, Motion for React, Supabase Auth/PostgreSQL/private Storage, Zod, and Vercel server hosting. Vitest and Playwright cover automated checks. Use npm and one package-lock.json when implementation starts.

## Users and purpose

A creator edits a configuration file to personalize a private advent calendar for their partner. The recipient reads daily sweet messages and plays occasional mini games on phone and computer with synchronized progress. Other creators reuse the template through separate deployments, one site per couple.

## Confirmed choices

- Easy customization through a small YAML settings file and numbered Markdown messages; no visual editor or shared multi-tenant platform.
- The UI and complete system are built and tested with neutral fixtures first. After launch, real content is published day by day, shortly before each day unlocks.
- Timeline (2026-11-27): build the full plan; launch after Phase 7 even if past December 1. Days unlocked before launch remain available as catch-up days.
- Strong password protection without an authenticator app.
- Future days locked by the server; past and missed days remain accessible.
- Foreground keepsake cabinet with a softly blurred snowy Christmas village behind it. Compare four cabinet colourways before final selection: original forest green/gold, ivory/champagne/gold, burgundy/gold, and midnight blue/gold.
- All four themes ship to production with a colour selector in Sound & settings (user decision, 2026-11-30); `appearance.theme` sets the default. Keep all other scene and interaction choices consistent between variants.
- Explicit romance-at-Christmas theme: the tree has heart-shaped ornaments and a heart-shaped topper instead of a star; an artistic, abstract (not realistic) foreground dove perches on the top of the calendar.
- Tactile, luxurious materials close to the reference: embossed surfaces, metallic gold, realistic depth, and soft shadows.
- Login begins behind a full-screen red velvet theatre curtain with an ivory-and-gold sign-in card (2026-11-28; replaces the password field beneath the cabinet). The right password parts the curtain, then the outer panels open: longer on the first-ever login and smooth/quick on subsequent logins. The sign-in page never says it is an advent calendar: it reads "For you" / "Open your surprise" (2026-11-30).
- Selecting a day zooms into that drawer, which becomes the content stage for its message or game.
- Phone and computer experiences are equally important. The phone layout keeps four columns and six rows, with narrower side panels and vertical scrolling when needed.
- A visible status area includes today's date, opened-day progress, the next-unlock countdown, and access to today's drawer and sound/settings.
- Ambient animation is gentle: slow snow, warm-window flicker, occasional sparkles, and subtle depth movement.
- Dove choice 7A: quietly alive, staying perched with subtle breathing, blinks, head tilts, and a brief look toward opened drawers.
- Opened-day choice 8A: the drawer closes after returning and gains a small gold heart seal and warm glow; it remains clickable.
- Sound choice 9A: optional gentle piano, soft drawer sounds, and a reveal chime; music is on by default and starts when she signs in (2026-11-30); effects are also on by default (2026-12-01).
- Claude and Codex share the canonical D: project folder and project instructions.

## Agreed plan defaults

- 24 days, December 1–24; configurable year, initially 2026.
- Midnight unlocking in the configured timezone, initially Europe/Budapest.
- Editable English interface text; neutral development fixtures until final personalization.
- Six reusable game types; final activity assignments are chosen during the content phase. Dates 4, 8, 12, 16, 20, and 23 are suggestions.
- Games can be skipped; each day requires a real message before it is published as ready, while development drafts and unpublished future days may be incomplete.
- Christmas Eve supports a longer personal letter, authored in the final content phase.
- See PLAN.md for the full visual, technical, security, content, and acceptance specification.

## Evidence and assets

The original supplied reference is saved at references/advent-calendar-reference.png. Three additional user-supplied colour references are saved at references/calendar-ivory-gold.png, references/calendar-burgundy-gold.png, and references/calendar-midnight-blue-gold.png. These guide cabinet colours/materials; they do not replace the romantic village, heart-decorated tree, or dove. No actual partner names, personal messages, photos, audio, or relationship details have been supplied. Example content must remain clearly labelled as examples.

## Workspace and status

Canonical workspace: D:\Advent calendar.
The specification and all UI interview choices are finalized. PLAN.md defines eight implementation phases with deliverables and exit checks; Claude should start with Phase 1. Final cabinet colour is intentionally selected after working previews in Phase 7. Real daily messages, personal media, game clues, and day assignments are published day by day in Phase 8, the final phase, which runs from launch through December 24. Application implementation, service provisioning, and deployment have not started.
