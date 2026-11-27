# Shared instructions for Claude Code and Codex

## Workspace and authority

- The canonical project folder is `D:\Advent calendar`. Open this folder in both tools.
- Read `PLAN.md`, `PRODUCT.md`, and `HANDOFF.md` before editing. `PLAN.md` is the approved implementation specification; later explicit user instructions take precedence.
- Visual references are in `references/`: the original green cabinet plus ivory/gold, burgundy/gold, and midnight-blue/gold variants. See the theme/reference table in `PLAN.md`.
- Keep shared instructions here. `CLAUDE.md` imports this file; do not create a conflicting copy of these rules.
- Chat histories are separate. Record durable decisions and progress in project documents.

## Collaboration

- Only one agent edits this working tree at a time. The other may review read-only.
- Inspect Git status and relevant changes before editing; preserve user and other-agent work.
- Do not switch branches, reset files, or overwrite another agent's changes without coordination.
- If parallel implementation is explicitly requested later, use isolated branches/worktrees with agreed ownership.
- Use npm and one committed `package-lock.json` once the application is scaffolded.
- Update `HANDOFF.md` only when the user explicitly asks before switching between Claude and Codex, in either direction. Do not rewrite it automatically after a phase or work session.
- Track routine phase status in `PLAN.md` and report changes/checks in the current chat. At a requested switch, summarize all changes since the previous handoff, current checks, blockers, and the next task.
- Treat `HANDOFF.md` as a snapshot from the last requested switch; verify it against current files, Git state, and the plan's phase table before resuming.
- Never include credentials, private messages, or personal media contents in handoff notes or logs.

## Product requirements

- One deployment per couple; personalize through a small settings file and numbered Markdown messages, not an online editor.
- First finalize the UI and build/test the complete system with clearly labelled neutral fixtures; do not require personal messages or media to begin implementation. After launch, real content is published day by day just before each unlock; publishing a day must never require later days to be finished.
- The foreground is a tactile, luxurious cabinet with 24 drawers in a four-by-six grid, retained on phones. A blurred snowy Christmas village sits behind it.
- Build forest-green/gold, ivory/gold, burgundy/gold, and midnight-blue/gold variants with a creator/development-preview selector. The user selects the final colour after testing; do not lock green or another variant prematurely. Theme switching must preserve progress, sessions, and date locks.
- The theme is romance at Christmas: heart-shaped tree ornaments, a heart topper instead of a star, and an artistic, abstract (not realistic) foreground dove perched on the cabinet's fixed top frame.
- Show visible opened-day progress and the next-unlock countdown. Use gentle ambient snow, window flicker, sparkles, and depth movement.
- Every successful login opens the closed cabinet: longer on the first-ever login, smooth and quick on later logins. Do not omit the returning-login animation.
- Opening a day zooms into its drawer as the content stage; do not replace this with the earlier floating-envelope concept.
- The dove stays perched and quietly alive; opened drawers close with gold heart seals/glows; optional piano and subtle effects start off until explicitly enabled. These are finalized choices 7A, 8A, and 9A.
- Deliver equally polished phone and desktop layouts, with accessible touch/keyboard controls and reduced-motion support.
- Build 24 message slots and six reusable, skippable game types. Real messages and activity assignments are supplied day by day after launch.
- Keep past days accessible. Enforce future-day locks using trusted server/database time.
- Synchronize meaningful progress through the database.
- Use strong password-only authentication, protected server-managed sessions, private media, and disabled public registration.
- Never send future content to the browser early or create a production unlock bypass.
- Keep personal configuration and secrets out of source control and frontend bundles.

## Implementation and checks

- Follow the selected Next.js/TypeScript, CSS Modules, Motion, and Supabase architecture and eight-phase roadmap in `PLAN.md`.
- For a phase-specific request, finish that phase and its exit checks, update the phase table in PLAN.md, then report without starting another phase. Do not update HANDOFF.md unless the user asks before switching agents. Determine the next phase from current repository state and the plan's phase table.
- Do not reopen the finalized UI interview. Final colour selection occurs after working comparisons in Phase 7; real content is published day by day in Phase 8.
- The application is scaffolded (Phase 1). Shared commands are documented in `README.md`; `npm run check` runs typecheck, lint, unit tests, fixture validation, and the production build. Do not claim commands or tests passed without running them.
- Keep the committed `package-lock.json` as the only lockfile.
- Run the checks relevant to each change. Before delivery, satisfy the acceptance tests in `PLAN.md`.
- Use the reference for composition and craftsmanship; create original, personalized artwork.
