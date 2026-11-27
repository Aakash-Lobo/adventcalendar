import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { expect, test, type Browser, type BrowserContext, type Page } from "@playwright/test";
import { parse } from "yaml";

/**
 * Phase 3 daily flow and synchronization through the real app.
 * Temporarily links the shared recipient to a synthetic calendar for 2025
 * (every ready day unlocked), then links it back to the fixture calendar.
 */
const PASSWORD = process.env.TEST_RECIPIENT_PASSWORD ?? "";
const EMAIL = process.env.RECIPIENT_ACCOUNT_EMAIL ?? "";
test.skip(!PASSWORD || !process.env.SUPABASE_SECRET_KEY, "needs TEST_RECIPIENT_PASSWORD and SUPABASE_SECRET_KEY");
test.describe.configure({ mode: "serial" });

const CAL = `e2e-flow-${randomBytes(4).toString("hex")}`;
const FIXTURE_CAL = (parse(readFileSync("content/fixtures/calendar.yaml", "utf8")) as { calendarId: string }).calendarId;
const admin = createClient(process.env.SUPABASE_URL ?? "", process.env.SUPABASE_SECRET_KEY ?? "", {
  auth: { persistSession: false, autoRefreshToken: false },
});
let userId = "";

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

/** Open the calendar and wait for any introduction to finish. */
async function calendarPage(context: BrowserContext) {
  const page = await context.newPage();
  await page.goto("/calendar");
  await page.getByRole("button", { name: "Skip intro" }).click({ timeout: 3000 }).catch(() => undefined);
  await expect(page.locator("[data-intro]")).toHaveCount(0);
  return page;
}

const drawer = (page: Page, day: number) => page.locator(`button[data-day="${day}"]`);
const openedCount = (page: Page) => page.getByTestId("opened-count");

test.beforeAll(async () => {
  const users = await admin.auth.admin.listUsers({ perPage: 1000 });
  const user = users.data.users.find((u) => u.email?.toLowerCase() === EMAIL.toLowerCase());
  if (!user) throw new Error("Recipient account not found; run npm run admin:recipient-password first");
  userId = user.id;
  await adminRpc("admin_upsert_calendar", {
    p_id: CAL,
    p_year: 2025,
    p_timezone: "Europe/Budapest",
    p_settings: {
      title: "[E2E] Flow calendar",
      names: { recipient: "[E2E] R", creator: "[E2E] C" },
      language: "en",
      appearance: { theme: "forest-gold", panelLettering: {} },
      text: {},
    },
  });
  for (let n = 1; n <= 24; n++) {
    await adminRpc("admin_upsert_day", {
      p_calendar_id: CAL,
      p_id: `day-${String(n).padStart(2, "0")}`,
      p_day: n,
      p_status: n === 2 ? "draft" : "ready",
      p_title: null,
      p_message: `[E2E] Day ${n} message.\n\nSecond paragraph.`,
      p_media: null,
      p_game: n === 5 ? { type: "tree", title: "[E2E] Tree activity" } : null,
    });
  }
  await adminRpc("admin_link_recipient", { p_user_id: userId, p_calendar_id: CAL });
});

test.afterAll(async () => {
  if (userId) await adminRpc("admin_link_recipient", { p_user_id: userId, p_calendar_id: FIXTURE_CAL });
  await adminRpc("admin_delete_calendar", { p_id: CAL });
});

let laptop: BrowserContext;
let phone: BrowserContext;
let laptopPage: Page;
let phonePage: Page;

test("first login plays the long opening once; a reload does not replay it", async ({ browser, baseURL }) => {
  laptop = await browser.newContext({ baseURL, extraHTTPHeaders: { "x-forwarded-for": freshIp() } });
  laptopPage = await laptop.newPage();
  await laptopPage.goto("/");
  await laptopPage.getByLabel("Password").fill(PASSWORD);
  await laptopPage.getByRole("button", { name: "Open the calendar" }).click();
  await expect(laptopPage).toHaveURL(/\/calendar$/);
  await expect(laptopPage.locator('[data-intro="first"]')).toBeVisible();
  await expect(laptopPage.locator("[data-intro]")).toHaveCount(0, { timeout: 5000 });

  await laptopPage.reload();
  await expect(laptopPage.locator("button[data-day]")).toHaveCount(24);
  await laptopPage.waitForTimeout(500);
  await expect(laptopPage.locator("[data-intro]")).toHaveCount(0);
});

test("a second device gets the short opening, and Skip intro works", async ({ browser, baseURL }) => {
  phone = await signedIn(browser, baseURL!);
  phonePage = await phone.newPage();
  await phonePage.goto("/calendar");
  await expect(phonePage.locator('[data-intro="returning"]')).toBeVisible();
  await phonePage.getByRole("button", { name: "Skip intro" }).click();
  await expect(phonePage.locator("[data-intro]")).toHaveCount(0);
});

test("open a day, read it, return; the other device syncs within 10 seconds", async () => {
  await expect(openedCount(laptopPage)).toHaveText("0 of 24 opened");
  await expect(drawer(phonePage, 1)).toHaveAttribute("data-state", "available");
  // No day content is sent before a drawer is opened.
  expect(await phonePage.content()).not.toContain("[E2E] Day");

  await drawer(laptopPage, 1).click();
  const stage = laptopPage.getByTestId("day-stage");
  await expect(stage.getByTestId("day-message")).toContainText("[E2E] Day 1 message.");
  await expect(stage.getByText("Second paragraph.")).toBeVisible();
  await expect(laptopPage.getByTestId("save-error")).toHaveCount(0);
  await stage.getByRole("button", { name: "Back to calendar" }).click();
  await expect(stage).toHaveCount(0);
  await expect(drawer(laptopPage, 1)).toBeFocused();
  await expect(drawer(laptopPage, 1)).toHaveAttribute("data-state", "opened");
  await expect(drawer(laptopPage, 1)).toHaveAttribute("data-revealed", "true");
  await expect(openedCount(laptopPage)).toHaveText("1 of 24 opened");

  const started = Date.now();
  await expect(drawer(phonePage, 1)).toHaveAttribute("data-state", "opened", { timeout: 10_000 });
  await expect(drawer(phonePage, 1)).toHaveAttribute("data-revealed", "true");
  await expect(openedCount(phonePage)).toHaveText("1 of 24 opened");
  console.log(`Second device synchronized after ${Date.now() - started} ms`);
});

test("returning to the tab synchronizes immediately", async () => {
  await drawer(phonePage, 3).click();
  await expect(phonePage.getByTestId("day-message")).toContainText("[E2E] Day 3");
  await phonePage.keyboard.press("Escape");
  await expect(phonePage.getByTestId("day-stage")).toHaveCount(0);
  await expect(drawer(phonePage, 3)).toBeFocused();

  await laptopPage.evaluate(() => window.dispatchEvent(new Event("focus")));
  await expect(drawer(laptopPage, 3)).toHaveAttribute("data-state", "opened", { timeout: 3000 });
  await expect(openedCount(laptopPage)).toHaveText("2 of 24 opened");
});

test("an unpublished day shows only the waiting note and is not counted", async () => {
  await expect(drawer(laptopPage, 2)).toHaveAttribute("data-state", "waiting");
  await drawer(laptopPage, 2).click();
  await expect(laptopPage.getByTestId("note")).toHaveText(
    "This gift is still being wrapped. Please wait just a little longer.",
  );
  await expect(laptopPage.getByTestId("day-stage")).toHaveCount(0);
  await expect(openedCount(laptopPage)).toHaveText("2 of 24 opened");
  expect((await laptop.request.get("/api/days/2")).status()).toBe(403);
});

test("a game day offers Skip to message", async () => {
  await drawer(laptopPage, 5).click();
  const stage = laptopPage.getByTestId("day-stage");
  await expect(stage).toHaveAttribute("data-phase", "activity");
  await expect(stage.getByTestId("day-message")).toHaveCount(0);
  await stage.getByRole("button", { name: "Skip to message" }).click();
  await expect(stage.getByTestId("day-message")).toContainText("[E2E] Day 5");
  await stage.getByRole("button", { name: "Back to calendar" }).click();
  await expect(drawer(laptopPage, 5)).toHaveAttribute("data-revealed", "true");
  const day = await (await laptop.request.get("/api/days/5")).json();
  expect(day.progress.activityStatus).toBe("skipped");
});

test("repeated, concurrent, and stale writes cannot erase progress or inflate the count", async ({ baseURL }) => {
  const post = (day: number, data: unknown) =>
    laptop.request.post(`/api/days/${day}/progress`, { headers: { Origin: baseURL! }, data });
  const results = await Promise.all(
    Array.from({ length: 10 }, (_, i) => post(6, { action: ["open", "reveal"][i % 2] })),
  );
  for (const r of results) expect(r.status()).toBe(200);
  expect(new Set(await Promise.all(results.map(async (r) => (await r.json()).openedAt))).size).toBe(1);

  expect((await post(5, { action: "complete" })).status()).toBe(200);
  const stale = await post(5, { action: "skip" });
  expect((await stale.json()).activityStatus).toBe("completed");

  const status = await (await laptop.request.get("/api/calendar")).json();
  expect(status.days.filter((d: { state: string }) => d.state === "opened")).toHaveLength(4); // days 1, 3, 5, 6

  // Rejected: other origins, unpublished days, malformed actions.
  expect((await laptop.request.post("/api/days/6/progress", { headers: { Origin: "https://evil.example" }, data: { action: "open" } })).status()).toBe(403);
  expect((await post(2, { action: "open" })).status()).toBe(403);
  expect((await post(6, { action: "unlock" })).status()).toBe(400);
  expect((await post(6, { action: "skip", output: {} })).status()).toBe(400);

  await expect(openedCount(laptopPage)).toHaveText("4 of 24 opened", { timeout: 10_000 });
});

test("a failed save is visible, never shown as opened, and can be retried", async () => {
  await laptopPage.route("**/api/days/7/progress", (route) => route.abort());
  await drawer(laptopPage, 7).click();
  const stage = laptopPage.getByTestId("day-stage");
  await expect(stage.getByTestId("day-message")).toContainText("[E2E] Day 7");
  await expect(stage.getByTestId("save-error")).toContainText("Not saved yet");
  await stage.getByRole("button", { name: "Back to calendar" }).click();
  await expect(drawer(laptopPage, 7)).toHaveAttribute("data-state", "available");
  await expect(laptopPage.getByTestId("save-error")).toBeVisible();
  // Polling does not hide the failure either.
  await laptopPage.evaluate(() => window.dispatchEvent(new Event("focus")));
  await expect(drawer(laptopPage, 7)).toHaveAttribute("data-state", "available");

  await laptopPage.unroute("**/api/days/7/progress");
  await laptopPage.getByTestId("save-error").getByRole("button", { name: "Try again" }).click();
  await expect(laptopPage.getByTestId("save-error")).toHaveCount(0);
  await expect(drawer(laptopPage, 7)).toHaveAttribute("data-state", "opened");
  await expect(drawer(laptopPage, 7)).toHaveAttribute("data-revealed", "true");
  await expect(openedCount(laptopPage)).toHaveText("5 of 24 opened");
});

test("a lost connection is shown and never unlocks anything", async () => {
  await laptopPage.route("**/api/calendar", (route) => route.abort());
  await laptopPage.evaluate(() => window.dispatchEvent(new Event("focus")));
  await expect(laptopPage.getByTestId("offline")).toBeVisible();
  await expect(drawer(laptopPage, 2)).toHaveAttribute("data-state", "waiting");
  await laptopPage.unroute("**/api/calendar");
  await laptopPage.evaluate(() => window.dispatchEvent(new Event("focus")));
  await expect(laptopPage.getByTestId("offline")).toHaveCount(0);
});

test("midnight unlocks the right drawer on time; a changed device clock cannot", async ({ browser, baseURL }) => {
  const serverNow = Date.parse((await (await laptop.request.get("/api/calendar")).json()).serverNow);
  const unlockAt = serverNow + 15_000;
  await adminRpc("admin_delay_day_unlock", { p_calendar_id: CAL, p_day: 24, p_unlock_at: new Date(unlockAt).toISOString() });

  // A device whose clock is a year ahead still sees day 24 locked, with a server-based countdown.
  const tampered = await signedIn(browser, baseURL!);
  const tamperedPage = await tampered.newPage();
  await tamperedPage.clock.install({ time: new Date(serverNow + 365 * 24 * 3600 * 1000) });
  await tamperedPage.goto("/calendar");
  await expect(drawer(tamperedPage, 24)).toHaveAttribute("data-state", "locked");
  await expect(tamperedPage.getByTestId("countdown")).toHaveText(/^Next door opens in 0m \d\ds$/);
  expect((await tampered.request.get("/api/days/24")).status()).toBe(403);

  await laptopPage.evaluate(() => window.dispatchEvent(new Event("focus")));
  await expect(drawer(laptopPage, 24)).toHaveAttribute("data-state", "locked");
  await expect(drawer(laptopPage, 23)).toHaveAttribute("data-state", "available");

  await expect(drawer(laptopPage, 24)).toHaveAttribute("data-state", "available", { timeout: 25_000 });
  const lag = Date.now() - unlockAt;
  console.log(`Day 24 became available ${lag} ms after its unlock time`);
  expect(lag).toBeLessThan(4000);
  await expect(laptopPage.getByTestId("countdown")).toHaveText("Every door is unlocked. Merry Christmas.");
  // Only day 24 changed.
  await expect(drawer(laptopPage, 23)).toHaveAttribute("data-state", "available");
  await expect(drawer(tamperedPage, 24)).toHaveAttribute("data-state", "available", { timeout: 12_000 });
  await tampered.close();
});

for (const width of [360, 390]) {
  test(`phone width ${width}px keeps four columns, 48 px targets, and no overflow`, async ({ browser, baseURL }) => {
    const context = await signedIn(browser, baseURL!, { viewport: { width, height: 800 }, hasTouch: true, isMobile: true });
    const page = await calendarPage(context);
    const boxes = await page.locator("button[data-day]").evaluateAll((els) =>
      els.map((el) => el.getBoundingClientRect()).map((r) => ({ x: Math.round(r.x), w: r.width, h: r.height })),
    );
    expect(new Set(boxes.map((b) => b.x)).size).toBe(4);
    for (const b of boxes) {
      expect(b.w).toBeGreaterThanOrEqual(48);
      expect(b.h).toBeGreaterThanOrEqual(48);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
    await drawer(page, 4).click();
    await expect(page.getByTestId("day-message")).toBeVisible();
    await context.close();
  });
}

test("an expired session is shown with a way to sign in again", async () => {
  await adminRpc("admin_expire_sessions", { p_user_id: userId });
  await laptopPage.evaluate(() => window.dispatchEvent(new Event("focus")));
  await expect(laptopPage.getByTestId("session-expired")).toBeVisible();
  await laptopPage.getByRole("link", { name: "Sign in again" }).click();
  await expect(laptopPage).toHaveURL(/\/$/);
  await laptop.close();
  await phone.close();
});
