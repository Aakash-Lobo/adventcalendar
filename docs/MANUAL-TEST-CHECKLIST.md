# Manual test checklist (before Phase 7)

Hands-on pass over the whole calendar using the synthetic fixtures. Tick items as you go and note anything odd next to the item.

## How "changing the database date" works

The hosted Supabase clock (`now()`) can't be changed. Instead, `content:preview` copies a content folder into a separate calendar called `<calendarId>-preview` and shifts **all unlock times** by the same amount, so the database behaves as if it were the date you ask for. The real/fixture calendar is never touched (the function refuses any id not ending in `-preview`).

```powershell
npm run content:preview -- --dir content/fixtures --day 8
```

| Flag | Effect |
|---|---|
| `--day N` | As if it were **noon** on December N (Europe/Budapest, from the fixture settings) |
| `--date 2026-12-08T23:59` | As if it were that exact local time |
| `--day 25` | Everything unlocked |
| `--hide-drafts` | Draft days show the "waiting" note instead of draft content |
| `--keep-progress` | Keep opened/completed days; **without it, progress and the first-ever-opening flag are wiped** |

Things to know:
- The time keeps running after the shift. With `--date 2026-12-08T23:59`, day 9 really unlocks about a minute later, which makes it easy to watch a live unlock.
- Each run is a fresh "now". To move forward while keeping progress, re-run with a later `--day` **and** `--keep-progress`.
- Your browser session stays valid between runs. Just reload the page.
- When you're done: `npm run db:seed:fixtures` links the recipient back to the fixture calendar.
- Sign in with the development test password (`TEST_RECIPIENT_PASSWORD` in `.env.local`).

Fixture map: games on days **4** memory, **8** trivia, **12** word, **16** hidden, **20–21** picture, **23** tree; day **22** is a **draft**; day 24 is a final plain day. Photos are on days **3** and **20**.

## 0. Setup
- [ ] `npm run check` passes (baseline before tinkering)
- [ ] `npm run dev` running, http://localhost:3000 opens
- [ ] Test on desktop **and** a phone (same Wi-Fi: `http://<pc-ip>:3000`, or DevTools device mode). Note: a phone on the LAN won't match `APP_ORIGIN`, so sign-in/progress may be refused there. Use DevTools mobile emulation on localhost if that happens.

## 1. Before December (today, real date)
```powershell
npm run content:preview -- --dir content/fixtures --date 2026-11-28T12:00
```
- [ ] All 24 drawers locked; clicking/tapping one gives a gentle "not yet", no content
- [ ] Countdown shows time to Dec 1 00:00 (Budapest); progress shows 0 / 24
- [ ] DevTools → Network: the `/api/calendar` response contains only day numbers, unlock times, states. **No message text, titles, or media**
- [ ] Opening http://localhost:3000/api/days/5 directly (while signed in) returns locked state, not content

## 2. Login and the opening animation
- [ ] Wrong password → generic error, no hint whether the account exists
- [ ] 5 wrong attempts → rate-limited message; waits ~15 min (or skip this one if impatient)
- [ ] Correct password → **first-ever** opening: curtain/cabinet parts slowly, the long version
- [ ] Sign out, sign in again → **quick** returning opening (still animated, not skipped)
- [x] ~~Skip button~~ removed at your request; drawers become usable only once uncovered
- [ ] Reload while signed in → no login screen, session kept
- [ ] To replay the first-ever opening: re-run `content:preview` **without** `--keep-progress`

## 3. Day 1 → normal daily flow
```powershell
npm run content:preview -- --dir content/fixtures --day 1
```
- [ ] Only day 1 is available; 2–24 locked; countdown to Dec 2
- [ ] Open day 1 → camera zooms into the drawer (not a floating envelope); message readable
- [ ] Back/close → reverse zoom; drawer now shows the **gold heart seal + glow**
- [ ] Progress shows 1 / 24; the sealed drawer is still clickable and reopens
- [ ] Keyboard: Tab reaches drawers in order, Enter/Space opens, Esc closes, focus returns to the drawer
- [ ] Reload → day 1 still sealed (progress came from the database, not just the browser)

## 4. Jumping forward with progress kept
```powershell
npm run content:preview -- --dir content/fixtures --day 9 --keep-progress
```
- [ ] Days 1–9 available, day 1 still sealed, 10–24 locked
- [ ] Past days you skipped (2–8) are all openable (cumulative access)
- [ ] Day 4 **memory** game: play, finish, completion saved
- [ ] Day 8 **trivia**: play; also try **Skip**, then reopen and **Play again**. Skip must not erase a completion
- [ ] Day 3 photo: image loads; copy the image URL, wait >2 minutes, open it → expired (signed URLs last 120 s)

## 5. Live unlock at midnight
```powershell
npm run content:preview -- --dir content/fixtures --date 2026-12-11T23:59 --keep-progress
```
- [ ] Countdown runs down to 0 with the page open
- [ ] Day 12 becomes available **without a manual reload** (or after one; note which)
- [ ] Day 12 **word** game works

## 6. Remaining games and the draft day
```powershell
npm run content:preview -- --dir content/fixtures --day 23 --keep-progress
```
- [ ] Day 16 **hidden**, day 20 and 21 **picture**, day 23 **tree** all playable and skippable
- [ ] Tree: place ornaments, leave, reopen → positions kept; same on a second browser
- [ ] Day 22 (draft) shows its content in preview mode; re-run with `--hide-drafts` → shows the waiting note instead
- [ ] Day 24 still locked

## 7. All unlocked / end state
```powershell
npm run content:preview -- --dir content/fixtures --day 25 --keep-progress
```
- [ ] All 24 available; countdown hidden or shows a sensible end message
- [ ] Open every remaining day → progress reaches 24 / 24

## 8. Clock-tampering check (trusted time)
- [ ] With the preview set to `--day 5`, change **Windows** date to Dec 20 and reload → still only days 1–5 open
- [ ] Set the Windows clock back afterwards

## 9. Sync across devices
- [ ] Sign in on a second browser (or incognito): same sealed drawers and game completions
- [ ] Open a day in browser A, reload B → it shows as opened
- [ ] **Sign out everywhere** in A → B is signed out on its next action/reload

## 10. Themes, sound and effects (Sound & settings)
- [ ] Switch through forest-green, ivory, burgundy, midnight-blue: progress, open state and locks unchanged; no re-login
- [ ] Reload → chosen preview theme behaves as expected (persisted or reset; note which)
- [ ] Music and effects are **on** on first visit (music starts after sign-in); turn off → stop; turn on → play
- [ ] No sound plays before you explicitly enable it

## 11. Scene and motion
- [ ] Blurred snowy village behind the cabinet; gentle snow, window flicker, sparkles, slight depth movement
- [ ] Dove perched on the top frame: breathing, occasional blink/head tilt, looks toward opened drawers
- [ ] Heart ornaments and heart tree topper visible
- [ ] Windows Settings → Accessibility → Visual effects → **Animation effects off**, reload → motion reduced (no big zooms/swings, snow calmed), everything still usable

## 12. Layout
- [ ] Phone width (~375 px): still a 4×6 grid, numbers legible, drawers easy to tap, no horizontal scroll
- [ ] Phone landscape and tablet look intentional
- [ ] Large desktop (1440 px+): cabinet centred, scene fills the screen
- [ ] Opened-day content and games fit on a phone without clipping

## 13. Cleanup
```powershell
npm run db:seed:fixtures
```
- [ ] Recipient linked back to the fixture calendar
- [ ] Windows clock correct again

## Notes / issues found
-
