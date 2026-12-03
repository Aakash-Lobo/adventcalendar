import { randomBytes } from "node:crypto";
import { mkdirSync, readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { expect, test, type Browser, type BrowserContext, type Page } from "@playwright/test";
import { parse } from "yaml";

/**
 * Phase 5: the six mini games through the real app. Every game is played to
 * completion, skipped, and replayed; hints, touch, dragging, the keyboard,
 * phone fit, and saved progress are checked. Uses a synthetic 2025 calendar
 * (every day unlocked) with synthetic game content and the synthetic fixture
 * photos, then links the recipient back to the fixture calendar.
 * Screenshots for review go to test-results/games/.
 */
const PASSWORD = process.env.TEST_RECIPIENT_PASSWORD ?? "";
const EMAIL = process.env.RECIPIENT_ACCOUNT_EMAIL ?? "";
test.skip(!PASSWORD || !process.env.SUPABASE_SECRET_KEY, "needs TEST_RECIPIENT_PASSWORD and SUPABASE_SECRET_KEY");
test.describe.configure({ mode: "serial" });

const SHOTS = "test-results/games";
const CAL = `e2e-games-${randomBytes(4).toString("hex")}`;
const FIXTURE_CAL = (parse(readFileSync("content/fixtures/calendar.yaml", "utf8")) as { calendarId: string }).calendarId;
const admin = createClient(process.env.SUPABASE_URL ?? "", process.env.SUPABASE_SECRET_KEY ?? "", {
  auth: { persistSession: false, autoRefreshToken: false },
});
let userId = "";

const PHOTO_A = { file: "fixture-photo-a.png", alt: "[E2E] Synthetic gradient image A" };
const PHOTO_B = { file: "fixture-photo-b.png", alt: "[E2E] Synthetic gradient image B" };
const PHRASE = "this is a sample fixture phrase";

const TRIVIA_QUESTIONS = [
  { question: "[E2E] Which colour is the sample trim?", options: ["Gold", "Silver", "Copper"], answer: 0, hint: "[E2E] It matches the numbers." },
  { question: "[E2E] How many drawers are there?", options: ["12", "24", "31", "48"], answer: 1 },
  { question: "[E2E] What shape is the topper?", options: ["Star", "Heart"], answer: 1, hint: "[E2E] Think romance." },
];

/** Synthetic game content for each day, exactly as the content contract defines it. */
const GAMES: Record<number, unknown> = {
  1: {
    type: "memory",
    title: "[E2E] Memory",
    cards: [{ illustration: "heart-ornament" }, { illustration: "candle" }, { illustration: "gift" }, { illustration: "bell" }],
  },
  2: { type: "trivia", title: "[E2E] Trivia", questions: TRIVIA_QUESTIONS },
  3: { type: "word", title: "[E2E] Word puzzle", phrase: PHRASE, hint: "[E2E] It starts with 'this'." },
  4: { type: "hidden", title: "[E2E] Hidden objects", scene: "winter-village" },
  5: { type: "picture", title: "[E2E] Picture puzzle", photo: PHOTO_A, illustration: "heart-tree" },
  6: { type: "tree", title: "[E2E] Decorate the tree" },
  7: { type: "picture", title: "[E2E] Picture (illustration)", illustration: "heart-tree" },
  8: { type: "memory", title: "[E2E] Memory (photos)", cards: [PHOTO_A, PHOTO_B, { illustration: "dove" }, { illustration: "mistletoe" }] },
  9: { type: "trivia", title: "[E2E] Trivia (no skip)", questions: TRIVIA_QUESTIONS, skippable: false },
};

async function adminRpc(fn: string, args: Record<string, unknown>) {
  const { data, error } = await admin.rpc(fn, args);
  if (error) throw new Error(`${fn}: ${error.message}`);
  return data;
}

const freshIp = () => `10.${[1, 2, 3].map(() => randomBytes(1)[0]).join(".")}`;

async function signedIn(browser: Browser, baseURL: string, options: Parameters<Browser["newContext"]>[0] = {}) {
  const context = await browser.newContext({ baseURL, extraHTTPHeaders: { "x-forwarded-for": freshIp() }, ...options });
  const res = await context.request.post("/api/auth/login", { headers: { Origin: baseURL }, data: { password: PASSWORD } });
  expect(res.status()).toBe(200);
  return context;
}

async function calendarPage(context: BrowserContext) {
  const page = await context.newPage();
  await page.goto("/calendar");
  await expect(page.locator("[data-intro-running]")).toHaveCount(0);
  return page;
}

const stage = (page: Page) => page.getByTestId("day-stage");
const game = (page: Page) => page.getByTestId("game");

async function openDay(page: Page, day: number) {
  await page.locator(`button[data-day="${day}"]`).click();
  await expect(stage(page)).toHaveAttribute("data-ready", "true");
}

async function backToCalendar(page: Page) {
  await page.getByRole("button", { name: "Back to calendar" }).click();
  await expect(stage(page)).toHaveCount(0);
}

async function progress(page: Page, day: number) {
  const res = await page.request.get(`/api/days/${day}`);
  expect(res.status()).toBe(200);
  return (await res.json()).progress as { activityStatus: string; revealedAt: string | null; activityOutput?: unknown };
}

async function expectDone(page: Page) {
  await expect(page.getByTestId("game-done")).toBeVisible();
  await expect(page.getByTestId("game-done")).toContainText("Beautifully done.");
}

// ───────── Solvers: each plays its game to the end through the UI ─────────

async function solveMemory(page: Page) {
  for (let pair = 0; pair < 4; pair++) {
    const cards = game(page).locator(`[data-pair="${pair}"]`);
    await cards.nth(0).click();
    await cards.nth(1).click();
    await expect(cards.nth(0)).toHaveAttribute("data-matched");
  }
}

async function solveTrivia(page: Page) {
  for (let q = 0; q < 3; q++) {
    await page.getByTestId("trivia-options").locator("[data-answer]").click();
    if (q < 2) await page.getByRole("button", { name: "Next question" }).click();
  }
}

async function solveWord(page: Page) {
  // Send any placed words back, then tap the words in order.
  const placed = page.getByTestId("word-phrase").locator("button");
  while ((await placed.count()) > 0) await placed.first().click();
  for (const word of PHRASE.split(" ")) await page.getByTestId("word-bank").locator(`[data-word="${word}"]`).first().click();
}

async function solveHidden(page: Page, tap = false) {
  for (const id of ["heart", "bell", "candle", "mitten", "candy-cane", "gift"]) {
    const object = page.locator(`[data-object="${id}"]`);
    if (tap) await object.tap();
    else await object.click();
    await expect(object).toHaveAttribute("data-found");
  }
}

async function solvePicture(page: Page, tap = false) {
  const board = page.getByTestId("picture-board");
  for (let slot = 0; slot < 9; slot++) {
    const tile = Number(await board.locator(`[data-slot="${slot}"]`).getAttribute("data-tile"));
    if (tile === slot) continue;
    const from = await board.locator(`[data-tile="${slot}"]`).getAttribute("data-slot");
    const a = board.locator(`[data-slot="${slot}"]`);
    const b = board.locator(`[data-slot="${from}"]`);
    if (tap) {
      await a.tap();
      await b.tap();
    } else {
      await a.click();
      await b.click();
    }
    await expect(board.locator(`[data-slot="${slot}"]`)).toHaveAttribute("data-tile", String(slot));
  }
}

/** Tap-to-select, then tap a keyboard spot on the tree, for every ornament still in the tray. */
async function solveTree(page: Page) {
  const tray = page.getByTestId("tree-tray").locator("[data-ornament]");
  while ((await tray.count()) > 0) {
    await tray.first().click();
    await page.getByRole("button", { name: "Place the ornament here" }).first().click();
  }
  await page.getByRole("button", { name: "Finish decorating" }).click();
}

const SOLVE: Record<number, (page: Page) => Promise<void>> = {
  1: solveMemory,
  2: solveTrivia,
  3: solveWord,
  4: (p) => solveHidden(p),
  5: (p) => solvePicture(p),
  6: solveTree,
  7: (p) => solvePicture(p),
  8: solveMemory,
};

// ───────── Setup ─────────

test.beforeAll(async () => {
  const users = await admin.auth.admin.listUsers({ perPage: 1000 });
  const user = users.data.users.find((u) => u.email?.toLowerCase() === EMAIL.toLowerCase());
  if (!user) throw new Error("Recipient account not found; run npm run admin:recipient-password first");
  userId = user.id;
  mkdirSync(SHOTS, { recursive: true });

  await adminRpc("admin_upsert_calendar", {
    p_id: CAL,
    p_year: 2025,
    p_timezone: "Europe/Budapest",
    p_settings: {
      title: "[E2E] Games calendar",
      names: { recipient: "[E2E] R", creator: "[E2E] C" },
      language: "en",
      appearance: { theme: "forest-gold", panelLettering: {} },
      text: {},
    },
  });
  for (let n = 1; n <= 24; n++) {
    const id = `day-${String(n).padStart(2, "0")}`;
    await adminRpc("admin_upsert_day", {
      p_calendar_id: CAL,
      p_id: id,
      p_day: n,
      p_status: "ready",
      p_title: null,
      p_message: `[E2E] Day ${n} message.\n\nA second neutral paragraph.`,
      p_media: null,
      p_game: GAMES[n] ?? null,
    });
  }
  // The synthetic fixture photos, in private Storage like real media.
  for (const [day, files] of [
    ["day-05", [PHOTO_A.file]],
    ["day-08", [PHOTO_A.file, PHOTO_B.file]],
  ] as const) {
    for (const file of files) {
      const { error } = await admin.storage
        .from("calendar-media")
        .upload(`${CAL}/${day}/${file}`, readFileSync(`content/fixtures/media/${file}`), { contentType: "image/png", upsert: true });
      if (error) throw new Error(`upload ${file}: ${error.message}`);
    }
  }
  await adminRpc("admin_link_recipient", { p_user_id: userId, p_calendar_id: CAL });
});

test.afterAll(async () => {
  if (userId) await adminRpc("admin_link_recipient", { p_user_id: userId, p_calendar_id: FIXTURE_CAL });
  await admin.storage
    .from("calendar-media")
    .remove([`${CAL}/day-05/${PHOTO_A.file}`, `${CAL}/day-08/${PHOTO_A.file}`, `${CAL}/day-08/${PHOTO_B.file}`]);
  await adminRpc("admin_delete_calendar", { p_id: CAL });
});

// ───────── Every game: skip, replay to completion, replay again and skip ─────────

let desktop: BrowserContext;
let page: Page;

test.beforeAll(async ({ browser, baseURL }) => {
  desktop = await signedIn(browser, baseURL!, { viewport: { width: 1440, height: 900 } });
});
test.afterAll(async () => desktop?.close());

for (const day of [1, 2, 3, 4, 5, 6, 7, 8]) {
  test(`day ${day} (${(GAMES[day] as { type: string }).type}): skip, then replay to completion; a later skip keeps it completed`, async () => {
    page ??= await calendarPage(desktop);
    await openDay(page, day);
    await expect(game(page)).toBeVisible();
    await expect(stage(page).getByRole("heading", { level: 3 })).toHaveText((GAMES[day] as { title: string }).title);

    // Skip path: straight to the message; progress says skipped.
    await page.getByRole("button", { name: "Skip to message" }).click();
    await expect(page.getByTestId("day-message")).toContainText(`[E2E] Day ${day} message.`);
    await expect.poll(async () => (await progress(page, day)).activityStatus).toBe("skipped");

    // Replay path, played to completion.
    await page.getByRole("button", { name: "Play again" }).click();
    await expect(game(page)).toBeVisible();
    await SOLVE[day]!(page);
    await expectDone(page);
    await expect.poll(async () => (await progress(page, day)).activityStatus).toBe("completed");
    await page.screenshot({ path: `${SHOTS}/1440-day${day}-done.png` });
    await page.getByRole("button", { name: "Read your message" }).click();
    await expect(page.getByTestId("day-message")).toBeVisible();

    // Replay once more and skip: completion is never downgraded.
    await page.getByRole("button", { name: "Play again" }).click();
    await page.getByRole("button", { name: "Skip to message" }).click();
    await expect(page.getByTestId("day-message")).toBeVisible();
    const saved = await progress(page, day);
    expect(saved.activityStatus).toBe("completed");
    expect(saved.revealedAt).not.toBeNull();
    await backToCalendar(page);
    await expect(page.locator(`button[data-day="${day}"]`)).toHaveAttribute("data-state", "opened");
  });
}

test("trivia with skippable: false has no Skip; the message opens only after three right answers", async () => {
  page ??= await calendarPage(desktop);
  await openDay(page, 9);
  await expect(game(page)).toBeVisible();
  await expect(page.getByRole("button", { name: "Skip to message" })).toHaveCount(0);
  // A wrong answer does not move on.
  await page.getByTestId("trivia-options").locator("button:not([data-answer])").first().click();
  await expect(page.getByRole("button", { name: "Next question" })).toHaveCount(0);
  await expect(page.getByTestId("day-message")).toHaveCount(0);
  await solveTrivia(page);
  await expectDone(page);
  await expect.poll(async () => (await progress(page, 9)).activityStatus).toBe("completed");
  await page.getByRole("button", { name: "Read your message" }).click();
  await expect(page.getByTestId("day-message")).toContainText("[E2E] Day 9 message.");
  await backToCalendar(page);
});

// ───────── Hints and gentle feedback ─────────

test("hints: memory peeks a pair, trivia shows the clue, word places the next word, hidden glows, picture moves a tile home", async () => {
  page ??= await calendarPage(desktop);

  await openDay(page, 1);
  await page.getByRole("button", { name: "Play again" }).click();
  await page.getByRole("button", { name: "Hint" }).click();
  await expect(game(page).locator("[data-peek]")).toHaveCount(2);
  await expect(game(page).locator("[data-peek]")).toHaveCount(0, { timeout: 3000 });
  await backToCalendar(page);

  await openDay(page, 2);
  await page.getByRole("button", { name: "Play again" }).click();
  // A wrong answer only fades; it can be tried again freely with no lives lost.
  await page.getByTestId("trivia-options").locator("button:not([data-answer])").first().click();
  await expect(game(page).getByRole("status").filter({ hasText: "Not quite" })).toBeVisible();
  await page.getByRole("button", { name: "Hint" }).click();
  await expect(page.getByTestId("hint-text")).toHaveText("[E2E] It matches the numbers.");
  await expect(page.getByRole("button", { name: "Hint" })).toHaveCount(0);
  await page.getByTestId("trivia-options").locator("[data-answer]").click();
  await expect(game(page).getByText("That's right!")).toBeVisible();
  await page.getByRole("button", { name: "Next question" }).click();
  // Question 2 has no hint configured, so there is no Hint button.
  await expect(page.getByRole("button", { name: "Hint" })).toHaveCount(0);
  await backToCalendar(page);

  await openDay(page, 3);
  await page.getByRole("button", { name: "Play again" }).click();
  // Placing every word in the wrong order gives a gentle note, never a failure.
  const bank = page.getByTestId("word-bank").locator("button");
  while ((await bank.count()) > 0) await bank.first().click();
  await expect(game(page).getByText("Almost — a few words are out of place.")).toBeVisible();
  await page.getByRole("button", { name: "Hint" }).click();
  await expect(page.getByTestId("hint-text")).toHaveText("[E2E] It starts with 'this'.");
  await expect(page.getByTestId("word-phrase").locator("button").first()).toHaveAttribute("data-word", "this");
  await backToCalendar(page);

  await openDay(page, 4);
  await page.getByRole("button", { name: "Play again" }).click();
  await page.getByRole("button", { name: "Hint" }).click();
  await expect(page.getByTestId("hint-glow")).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/1440-hidden-hint.png` });
  await backToCalendar(page);

  await openDay(page, 7);
  await page.getByRole("button", { name: "Play again" }).click();
  const board = page.getByTestId("picture-board");
  const home = () => board.locator("[data-slot]").evaluateAll((els) => els.filter((e) => e.dataset.slot === e.dataset.tile).length);
  const before = await home();
  await page.getByRole("button", { name: "Hint" }).click();
  expect(await home()).toBeGreaterThan(before);
  await backToCalendar(page);
});

// ───────── Dragging and the keyboard ─────────

async function dragTo(page: Page, from: { x: number; y: number }, to: { x: number; y: number }) {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x + 10, from.y + 10, { steps: 3 });
  await page.mouse.move(to.x, to.y, { steps: 10 });
  await page.mouse.up();
}

const center = async (locator: ReturnType<Page["locator"]>) => {
  const box = (await locator.boundingBox())!;
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
};

test("word puzzle: words can be dragged into the phrase and reordered", async () => {
  page ??= await calendarPage(desktop);
  await openDay(page, 3);
  await page.getByRole("button", { name: "Play again" }).click();
  const phrase = page.getByTestId("word-phrase");
  const box = (await phrase.boundingBox())!;
  const end = { x: box.x + box.width - 8, y: box.y + box.height - 8 };

  await dragTo(page, await center(page.getByTestId("word-bank").locator('[data-word="is"]')), end);
  await expect(phrase.locator("button")).toHaveCount(1);
  await dragTo(page, await center(page.getByTestId("word-bank").locator('[data-word="this"]')), end);
  await expect(phrase.locator("button")).toHaveText(["is", "this"]);
  // Drop "this" onto "is" to put it first.
  await dragTo(page, await center(phrase.locator('[data-word="this"]')), await center(phrase.locator('[data-word="is"]')));
  await expect(phrase.locator("button")).toHaveText(["this", "is"]);
  // Dragging a word back to the bank removes it.
  const bankBox = (await page.getByTestId("word-bank").boundingBox())!;
  await dragTo(page, await center(phrase.locator('[data-word="is"]')), { x: bankBox.x + 8, y: bankBox.y + bankBox.height - 8 });
  await expect(phrase.locator("button")).toHaveText(["this"]);
  for (const word of PHRASE.split(" ").slice(1)) await page.getByTestId("word-bank").locator(`[data-word="${word}"]`).click();
  await expectDone(page);
  await backToCalendar(page);
});

test("tree: drag, tap, and keyboard placement; the arrangement is saved and restored", async ({ browser, baseURL }) => {
  page ??= await calendarPage(desktop);
  await openDay(page, 6);
  await page.getByRole("button", { name: "Play again" }).click();
  const area = page.getByTestId("tree-area");
  const tray = page.getByTestId("tree-tray");

  // The saved arrangement from the earlier completion is restored on replay.
  await expect(area.locator("[data-placed]")).toHaveCount(5);
  // Drag every ornament back to the tray, then decorate afresh.
  while ((await area.locator("[data-placed]").count()) > 0) {
    await dragTo(page, await center(area.locator("[data-placed]").first()), await center(tray));
  }
  await expect(tray.locator("[data-ornament]")).toHaveCount(5);

  const box = (await area.boundingBox())!;
  const at = (fx: number, fy: number) => ({ x: box.x + box.width * fx, y: box.y + box.height * fy });
  // Two by dragging.
  await dragTo(page, await center(tray.locator("[data-ornament]").first()), at(0.5, 0.4));
  await dragTo(page, await center(tray.locator("[data-ornament]").first()), at(0.35, 0.7));
  // A drop on the sky is ignored: the ornament stays in the tray.
  await dragTo(page, await center(tray.locator("[data-ornament]").first()), at(0.06, 0.1));
  await expect(tray.locator("[data-ornament]")).toHaveCount(3);
  // Two by tap-to-select, tap-to-place.
  for (const [fx, fy] of [
    [0.62, 0.58],
    [0.55, 0.78],
  ]) {
    await tray.locator("[data-ornament]").first().click();
    await page.mouse.click(at(fx!, fy!).x, at(fx!, fy!).y);
  }
  await expect(tray.locator("[data-ornament]")).toHaveCount(1);
  // One with the keyboard only.
  await tray.locator("[data-ornament]").first().focus();
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: "Place the ornament here" }).first().focus();
  await page.keyboard.press("Enter");
  await expect(area.locator("[data-placed]")).toHaveCount(5);
  await page.screenshot({ path: `${SHOTS}/1440-tree-decorated.png` });

  const positions = await area.locator("[data-placed]").evaluateAll((els) => els.map((e) => (e as HTMLElement).style.left));
  await page.getByRole("button", { name: "Finish decorating" }).click();
  await expectDone(page);
  await expect
    .poll(async () => ((await progress(page, 6)).activityOutput as { ornaments: unknown[] } | null)?.ornaments.length)
    .toBe(5);

  // Another device sees the same saved decoration when it replays.
  const device = await signedIn(browser, baseURL!, { viewport: { width: 1440, height: 900 } });
  const other = await calendarPage(device);
  await openDay(other, 6);
  await other.getByRole("button", { name: "Play again" }).click();
  await expect(other.getByTestId("tree-area").locator("[data-placed]")).toHaveCount(5);
  const restored = await other
    .getByTestId("tree-area")
    .locator("[data-placed]")
    .evaluateAll((els) => els.map((e) => (e as HTMLElement).style.left));
  expect(restored).toEqual(positions);
  await device.close();
  await backToCalendar(page);
});

test("memory and picture puzzle can be played with the keyboard", async () => {
  page ??= await calendarPage(desktop);
  await openDay(page, 7);
  await page.getByRole("button", { name: "Play again" }).click();
  const board = page.getByTestId("picture-board");
  // The first misplaced slot, and the slot holding the tile that belongs there.
  const slot = await board
    .locator("[data-slot]")
    .evaluateAll((els) => els.find((e) => e.dataset.slot !== e.dataset.tile)!.dataset.slot!);
  const from = await board.locator(`[data-tile="${slot}"]`).getAttribute("data-slot");
  // Select with Enter, then Space on the other tile to swap.
  await board.locator(`[data-slot="${slot}"]`).focus();
  await page.keyboard.press("Enter");
  await expect(board.locator(`[data-slot="${slot}"]`)).toHaveAttribute("aria-pressed", "true");
  await board.locator(`[data-slot="${from}"]`).focus();
  await page.keyboard.press(" ");
  await expect(board.locator(`[data-slot="${slot}"]`)).toHaveAttribute("data-tile", slot);
  await backToCalendar(page);

  await openDay(page, 1);
  await page.getByRole("button", { name: "Play again" }).click();
  const card = game(page).locator('[data-pair="0"]').first();
  await card.focus();
  await page.keyboard.press("Enter");
  await expect(card).toHaveAttribute("aria-label", /Heart ornament/);
  await backToCalendar(page);
  // Focus returns to the drawer after the stage closes.
  await expect(page.locator('button[data-day="1"]')).toBeFocused();
});

test("photo games load the private photos through short-lived signed URLs", async () => {
  page ??= await calendarPage(desktop);
  await openDay(page, 8);
  await page.getByRole("button", { name: "Play again" }).click();
  const photos = game(page).locator('img[src*="token="]');
  await expect(photos).toHaveCount(4);
  await expect.poll(() => photos.evaluateAll((imgs) => imgs.every((i) => (i as HTMLImageElement).naturalWidth > 0))).toBe(true);
  await backToCalendar(page);

  await openDay(page, 5);
  await page.getByRole("button", { name: "Play again" }).click();
  await expect(game(page).locator('img[src*="token="]')).toHaveCount(10);
  await page.screenshot({ path: `${SHOTS}/1440-picture-photo.png` });
  await backToCalendar(page);
});

// ───────── Phones: touch, fit, readable text, and every theme ─────────

/** Revealed days open on the message; earlier tests in this file reveal them. */
async function replayIfRevealed(p: Page) {
  const again = p.getByRole("button", { name: "Play again" });
  if (await again.isVisible()) await again.click();
}

const THEMES = ["forest-gold", "ivory-gold", "burgundy-gold", "midnight-gold"] as const;

for (const width of [360, 390]) {
  test(`${width} px phone with touch: every game fits, stays readable, and can be finished by tapping`, async ({ browser, baseURL }) => {
    test.setTimeout(120_000);
    const phone = await signedIn(browser, baseURL!, {
      viewport: { width, height: 780 },
      hasTouch: true,
      isMobile: true,
      deviceScaleFactor: 2,
    });
    const p = await calendarPage(phone);
    for (const day of [1, 2, 3, 4, 5, 6]) {
      await openDay(p, day);
      await replayIfRevealed(p);
      await expect(game(p)).toBeVisible();
      await expect(p.getByTestId("game-loading")).toHaveCount(0);
      // No horizontal overflow anywhere, and every control is a comfortable size.
      const fit = await p.evaluate(() => {
        const surface = document.querySelector("dialog [class*='stageSurface']") as HTMLElement;
        const controls = [...document.querySelectorAll<HTMLElement>("[data-testid='game'] button")].filter((b) => b.offsetParent);
        return {
          page: document.documentElement.scrollWidth <= window.innerWidth,
          surface: surface.scrollWidth <= surface.clientWidth,
          small: controls
            .map((b) => b.getBoundingClientRect())
            .filter((r) => r.width < 44 || r.height < 44)
            .map((r) => `${Math.round(r.width)}×${Math.round(r.height)}`),
          minFont: Math.min(
            ...[...document.querySelectorAll<HTMLElement>("[data-testid='game'] p, [data-testid='game'] button, [data-testid='game'] li")]
              .filter((e) => e.offsetParent && e.textContent?.trim())
              .map((e) => parseFloat(getComputedStyle(e).fontSize)),
          ),
        };
      });
      expect(fit.page, `day ${day} page overflow`).toBe(true);
      expect(fit.surface, `day ${day} stage overflow`).toBe(true);
      expect(fit.small, `day ${day} small targets`).toEqual([]);
      expect(fit.minFont, `day ${day} smallest text`).toBeGreaterThanOrEqual(13);
      await p.screenshot({ path: `${SHOTS}/${width}-day${day}.png`, fullPage: false });
      await p.getByRole("button", { name: "Back to calendar" }).tap();
      await expect(stage(p)).toHaveCount(0);
    }

    // Finish two games by touch alone.
    await openDay(p, 4);
    await replayIfRevealed(p);
    await solveHidden(p, true);
    await expectDone(p);
    await p.getByRole("button", { name: "Back to calendar" }).tap();
    await openDay(p, 7);
    await replayIfRevealed(p);
    await solvePicture(p, true);
    await expectDone(p);
    await p.getByRole("button", { name: "Back to calendar" }).tap();
    await phone.close();
  });
}

test("every theme renders the games readably", async ({ browser, baseURL }) => {
  test.setTimeout(120_000);
  for (const theme of THEMES) {
    const context = await signedIn(browser, baseURL!, { viewport: { width: 390, height: 844 } });
    await context.addCookies([{ name: "cabinet-theme", value: theme, url: baseURL! }]);
    const p = await calendarPage(context);
    await expect(p.locator(`[data-theme="${theme}"]`).first()).toBeAttached();
    for (const day of [1, 2]) {
      await openDay(p, day);
      await replayIfRevealed(p);
      await expect(p.getByTestId("game-loading")).toHaveCount(0);
      await p.screenshot({ path: `${SHOTS}/390-${theme}-day${day}.png` });
      await backToCalendar(p);
    }
    await context.close();
  }
});

test("reduced motion: the memory game still flips and completes", async ({ browser, baseURL }) => {
  const context = await signedIn(browser, baseURL!, { reducedMotion: "reduce", viewport: { width: 1440, height: 900 } });
  const p = await calendarPage(context);
  await openDay(p, 1);
  await replayIfRevealed(p);
  const duration = await game(p)
    .locator("[class*='memoryInner']")
    .first()
    .evaluate((e) => getComputedStyle(e).transitionDuration);
  expect(parseFloat(duration)).toBeLessThan(0.01);
  await solveMemory(p);
  await expectDone(p);
  await context.close();
});
