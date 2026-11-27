# Project handoff

Updated: 2026-11-27 (Europe/Budapest)

## Current state

- PLAN.md is finalized with eight implementation phases, deliverables, exit checks, and a Phase 1 starter prompt.
- All UI interview choices are confirmed, including 7A, 8A, and 9A.
- PRODUCT.md records product choices. AGENTS.md contains shared rules; CLAUDE.md imports it.
- Four supplied cabinet references are preserved in references/.
- Canonical workspace: D:\Advent calendar. Open this same folder in Claude Code and Codex.
- No application scaffold, dependencies, backend services, credentials, deployment, or implementation tests have been created.
- The earlier C: workspace remains preserved.

## Finalized choices

- One private site per couple, customized with a small YAML settings file and numbered Markdown messages.
- Real 24-day content comes last, in Phase 8; use neutral fixtures through Phase 7.
- Strong password-only authentication, server-enforced dates, cumulative past-day access, and synchronized progress.
- Tactile cabinet over a blurred romantic Christmas village, with heart ornaments and a heart-shaped tree topper.
- Four-by-six grid on phone and desktop, visible progress/countdown, and gentle ambient motion.
- Closed-cabinet password screen; every login opens the panels, longer first-ever and quick on subsequent logins.
- Drawer zoom reveal with reverse transition on return.
- 7A: quietly alive, perched dove with restrained breathing, blinks, head tilts, and looks toward opened drawers.
- 8A: opened drawers close and retain a gold heart seal and warm glow, remaining clickable.
- 9A: optional gentle piano and subtle effects; audio starts off and requires explicit activation.
- Build all four cabinet colourways. The user chooses the final colour from working previews in Phase 7.

## Phase status

All eight implementation phases are **not started**. Planning/document verification is not application implementation.

## Next task for Claude

Implement Phase 1 only using the starter prompt in PLAN.md. Read the whole specification and references first. Establish the application scaffold, shared commands, configuration contracts, and neutral fixtures; complete the Phase 1 exit checks. Update the plan's phase table and report in chat without starting Phase 2. Update this handoff only when the user asks before switching agents.

## Update only when requested before switching agents

The user will ask the outgoing agent to update this file before switching from Claude to Codex or from Codex to Claude. Do not update it automatically after phases or work sessions. Routine progress belongs in PLAN.md's phase-status table and the active chat. This file is a snapshot; the receiving agent must verify it against the current files and phase table.

## Handoff format at the requested switch

When requested, summarize all work since the previous handoff: phase/status, completed changes, actual verification commands and results, reviewable artifacts, blockers or missing prerequisites, and the next concrete task. Do not mark completion if required checks remain unverified. Keep credentials, actual messages, and personal media contents out of this file.

## Verification

Finalization checks cover the eight-phase roadmap, all three final UI choices, reference presence, deferred final colour selection, last-phase content entry, and removal of stale interview instructions. No application tests exist yet.

## Shared working rules

One agent edits this working tree at a time; the other may review read-only. Inspect existing changes and preserve them. Use one repository, npm, and one committed lockfile once scaffolded. Chat histories do not transfer between agents; these files carry the handoff.
