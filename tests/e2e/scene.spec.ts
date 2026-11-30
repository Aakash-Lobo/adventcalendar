import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { expect, test, type Browser, type BrowserContext, type Page } from "@playwright/test";
import { parse } from "yaml";

/**
 * Phase 4 scene checks through the real app: the opening sequence, theme
 * comparison, drawer zoom, reduced motion, hidden-tab pausing, and audio.
 * Also captures the visual review set (every theme × width × state) into
 * test-results/scene/. Temporarily links the shared recipient to synthetic
 * calendars, then links it back to the fixture calendar.
 */
const PASSWORD = process.env.TEST_RECIPIENT_PASSWORD ?? "";
const EMAIL = process.env.RECIPIENT_ACCOUNT_EMAIL ?? "";
test.skip(!PASSWORD || !process.env.SUPABASE_SECRET_KEY, "needs TEST_RECIPIENT_PASSWORD and SUPABASE_SECRET_KEY");
test.describe.configure({ mode: "serial" });

const THEMES = ["forest-gold", "ivory-gold", "burgundy-gold", "midnight-gold"] as const;
const WIDTHS = [
  { name: "360", width: 360, height: 780, mobile: true },
  { name: "390", width: 390, height: 844, mobile: true },
  { name: "tablet", width: 768, height: 1024, mobile: true },
  { name: "1440", width: 1440, height: 900, mobile: false },
] as const;
const SHOTS = "test-results/scene";

const SUFFIX = randomBytes(4).toString("hex");
const OPEN_CAL = `e2e-scene-${SUFFIX}`;
const LOCKED_CAL = `e2e-scene-locked-${SUFFIX}`;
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

async function makeCalendar(id: string, year: number) {
  await adminRpc("admin_upsert_calendar", {
    p_id: id,
    p_year: year,
    p_timezone: "Europe/Budapest",
    p_settings: {
      title: "[E2E] Scene calendar",
      names: { recipient: "[E2E] R", creator: "[E2E] C" },
      language: "en",
      appearance: { theme: "forest-gold", panelLettering: { left: "Example", right: "Lettering" } },
      text: {},
    },
  });
  for (let n = 1; n <= 24; n++) {
    await adminRpc("admin_upsert_day", {
      p_calendar_id: id,
      p_id: `day-${String(n).padStart(2, "0")}`,
      p_day: n,
      p_status: n === 2 ? "draft" : "ready",
      p_title: n === 1 ? "[E2E] A neutral title" : null,
      p_message: `[E2E] Day ${n} message.\n\nA second neutral paragraph that shows how longer text reads on the ivory content surface inside the expanded drawer.`,
      p_media: null,
      p_game: null,
    });
  }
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

const drawer = (page: Page, day: number) => page.locator(`button[data-day="${day}"]`);

async function setTheme(context: BrowserContext, baseURL: string, theme: string) {
  await context.addCookies([{ name: "cabinet-theme", value: theme, url: baseURL }]);
}

test.beforeAll(async () => {
  const users = await admin.auth.admin.listUsers({ perPage: 1000 });
  const user = users.data.users.find((u) => u.email?.toLowerCase() === EMAIL.toLowerCase());
  if (!user) throw new Error("Recipient account not found; run npm run admin:recipient-password first");
  userId = user.id;
  await makeCalendar(OPEN_CAL, 2025);
  await makeCalendar(LOCKED_CAL, 2026);
  await adminRpc("admin_link_recipient", { p_user_id: userId, p_calendar_id: OPEN_CAL });
});

test.afterAll(async () => {
  if (userId) await adminRpc("admin_link_recipient", { p_user_id: userId, p_calendar_id: FIXTURE_CAL });
  await adminRpc("admin_delete_calendar", { p_id: OPEN_CAL });
  await adminRpc("admin_delete_calendar", { p_id: LOCKED_CAL });
});

test("first login opens the closed cabinet slowly; refresh and drawer return do not replay it", async ({ browser, baseURL }) => {
  const context = await signedIn(browser, baseURL!);
  const page = await context.newPage();
  await page.goto("/calendar");
  const cabinet = page.locator("[data-open], [class*='cabinet']").first();
  await expect(page.locator('[data-intro-running="first"]')).toBeVisible();
  // The theatre curtain parts first; the panels open after it.
  await expect(page.locator("[data-curtain]")).toBeAttached();
  // Motion evidence: frames through the first-ever opening.
  for (const frame of ["a", "b", "c", "d", "e"]) {
    await page.screenshot({ path: `${SHOTS}/motion-opening-${frame}.png` });
    await page.waitForTimeout(400);
  }
  await expect(page.locator("[data-intro-running]")).toHaveCount(0, { timeout: 5000 });
  await expect(page.locator("[data-curtain]")).toHaveCount(0);
  await expect(cabinet).toBeVisible();
  await expect(page.locator("[data-open]")).toHaveCount(1);

  // The scene's required motifs.
  await expect(page.locator("svg path[fill='url(#tree-heart-red)']").first()).toBeAttached();
  await expect(page.locator("[data-look], [class*='dove']").first()).toBeAttached();
  // Every number 1–24 exactly once.
  const numbers = await page.locator("button[data-day]").evaluateAll((els) => els.map((e) => Number(e.getAttribute("data-day"))));
  expect([...numbers].sort((a, b) => a - b)).toEqual(Array.from({ length: 24 }, (_, i) => i + 1));

  await page.reload();
  await expect(page.locator("[data-intro-running]")).toHaveCount(0);
  await expect(page.locator("[data-open]")).toHaveCount(1);
  await context.close();
});

test("another device gets the short opening", async ({ browser, baseURL }) => {
  const context = await signedIn(browser, baseURL!);
  const page = await context.newPage();
  const start = Date.now();
  await page.goto("/calendar");
  await expect(page.locator('[data-intro-running="returning"]')).toBeVisible();
  await expect(page.locator("[data-intro-running]")).toHaveCount(0, { timeout: 3000 });
  expect(Date.now() - start).toBeLessThan(4000);
  await context.close();
});

test("sign-in curtain: a wrong password keeps it closed; the right one parts it, then the panels open", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, extraHTTPHeaders: { "x-forwarded-for": freshIp() } });
  const page = await context.newPage();
  await page.goto("/");
  await expect(page.locator('[data-curtain="closed"]')).toBeVisible();
  await expect(page.getByRole("heading", { name: "For you" })).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/curtain-signin-1440.png` });

  await page.getByLabel("Password").fill("not-the-password");
  await page.getByRole("button", { name: "Open your surprise" }).click();
  await expect(page.locator("#login-error")).toHaveText("That didn't work. Please try again.");
  await expect(page.locator("[data-curtain] [data-shiver]")).toBeAttached();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator("button[data-day]")).toHaveCount(0);

  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Open your surprise" }).click();
  await expect(page).toHaveURL(/\/calendar$/);
  await expect(page.locator('[data-curtain="opening"]')).toBeAttached();
  await page.screenshot({ path: `${SHOTS}/curtain-parting-1440.png` });
  // Panels are still closed while the curtain parts, and open once it has gone.
  await expect(page.locator("[data-curtain]")).toHaveCount(0, { timeout: 3000 });
  await expect(page.locator("[data-intro-running]")).toHaveCount(0, { timeout: 3000 });
  await expect(page.locator("[data-open]")).toHaveCount(1);
  await context.close();

  // Phone width and reduced motion: the same curtain, then a brief crossfade.
  const phone = await browser.newContext({
    baseURL,
    viewport: { width: 360, height: 780 },
    reducedMotion: "reduce",
    extraHTTPHeaders: { "x-forwarded-for": freshIp() },
  });
  const phonePage = await phone.newPage();
  await phonePage.goto("/");
  const overflow = await phonePage.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  await phonePage.screenshot({ path: `${SHOTS}/curtain-signin-360.png` });
  await phonePage.getByLabel("Password").fill(PASSWORD);
  await phonePage.getByRole("button", { name: "Open your surprise" }).click();
  await expect(phonePage).toHaveURL(/\/calendar$/);
  await expect(phonePage.locator("[data-curtain]")).toHaveCount(0, { timeout: 1500 });
  await expect(phonePage.locator("[data-intro-running]")).toHaveCount(0, { timeout: 1500 });
  await phone.close();
});

test("drawer zoom: content after the zoom, Escape reverses it, focus returns, and a heart seal remains", async ({ browser, baseURL }) => {
  const context = await signedIn(browser, baseURL!);
  const page = await calendarPage(context);
  await drawer(page, 3).click();
  const stage = page.getByTestId("day-stage");
  // Motion evidence: frames through the pull-and-zoom.
  for (const frame of ["a", "b", "c"]) {
    await page.screenshot({ path: `${SHOTS}/motion-zoom-${frame}.png` });
    await page.waitForTimeout(120);
  }
  await expect(stage).toHaveAttribute("data-ready", "true");
  await expect(stage.getByTestId("day-message")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(stage).toHaveCount(0);
  await expect(drawer(page, 3)).toBeFocused();
  await expect(drawer(page, 3)).toHaveAttribute("data-state", "opened");
  await expect(drawer(page, 3).locator("svg circle").first()).toBeVisible();
  await context.close();
});

test("theme selector changes colour only: states, progress, and the session are unchanged", async ({ browser, baseURL }) => {
  const context = await signedIn(browser, baseURL!);
  const page = await calendarPage(context);
  const states = () => page.locator("button[data-day]").evaluateAll((els) => els.map((e) => `${e.getAttribute("data-day")}:${e.getAttribute("data-state")}`));
  const before = await states();
  const count = await page.getByTestId("opened-count").textContent();
  await page.getByRole("button", { name: "Sound & settings" }).click();
  for (const theme of THEMES) {
    await page.getByTestId("theme-selector").getByRole("radio").nth(THEMES.indexOf(theme)).check();
    await expect(page.locator(`[data-theme="${theme}"]`).first()).toBeVisible();
    expect(await states()).toEqual(before);
    await expect(page.getByTestId("opened-count")).toHaveText(count!);
  }
  await page.reload();
  await expect(page.locator('[data-theme="midnight-gold"]').first()).toBeAttached();
  expect(await states()).toEqual(before);
  await context.close();
});

test("music and effects are on by default, wait for a user action, and a refused playback is reported", async ({ browser, baseURL }) => {
  const context = await signedIn(browser, baseURL!);
  await context.addInitScript(() => {
    const w = window as unknown as { __audioContexts: number; AudioContext: typeof AudioContext };
    w.__audioContexts = 0;
    const Real = w.AudioContext;
    w.AudioContext = class extends Real {
      constructor(...args: ConstructorParameters<typeof AudioContext>) {
        super(...args);
        w.__audioContexts++;
      }
      resume(): Promise<void> {
        return Promise.reject(new DOMException("blocked", "NotAllowedError"));
      }
    } as typeof AudioContext;
  });
  const page = await calendarPage(context);
  // No audio is created by the page on its own, only after a user action.
  expect(await page.evaluate(() => (window as unknown as { __audioContexts: number }).__audioContexts)).toBe(0);
  await page.getByRole("button", { name: "Sound & settings" }).click();
  await expect(page.getByRole("switch", { name: "Music" })).toHaveAttribute("aria-checked", "true");
  await expect(page.getByRole("switch", { name: "Sound effects" })).toHaveAttribute("aria-checked", "true");
  await page.getByRole("switch", { name: "Music" }).click();
  await page.getByRole("switch", { name: "Music" }).click();
  await expect(page.getByText("Your browser kept the sound off. Tap again to try.")).toBeVisible();
  await context.close();
});

test("hidden tab pauses the scene; reduced motion uses brief transitions", async ({ browser, baseURL }) => {
  const context = await signedIn(browser, baseURL!, { reducedMotion: "reduce" });
  const page = await context.newPage();
  await page.goto("/calendar");
  await expect(page.locator("[data-intro-running]")).toHaveCount(0, { timeout: 1500 });
  await drawer(page, 5).click();
  await expect(page.getByTestId("day-stage")).toHaveAttribute("data-ready", "true", { timeout: 600 });
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("day-stage")).toHaveCount(0, { timeout: 600 });

  await page.evaluate(() => {
    Object.defineProperty(document, "hidden", { configurable: true, get: () => true });
    Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "hidden" });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect(page.locator("[data-paused]")).toHaveCount(2);
  await context.close();
});

test("visual review set: every theme at 360, 390, tablet, and 1440 px", async ({ browser, baseURL }) => {
  test.setTimeout(240_000);
  // A few opened days so seals and lit windows appear.
  const seed = await signedIn(browser, baseURL!);
  for (const day of [1, 7, 12, 21]) {
    for (const action of ["open", "reveal"]) {
      const res = await seed.request.post(`/api/days/${day}/progress`, { headers: { Origin: baseURL! }, data: { action } });
      expect(res.ok()).toBe(true);
    }
  }
  await seed.close();

  for (const size of WIDTHS) {
    const options = { viewport: { width: size.width, height: size.height }, isMobile: size.mobile, hasTouch: size.mobile };
    for (const theme of THEMES) {
      // Closed cabinet (login page).
      const anon = await browser.newContext({ baseURL, ...options });
      await setTheme(anon, baseURL!, theme);
      const login = await anon.newPage();
      await login.goto("/");
      await login.waitForTimeout(500);
      await login.screenshot({ path: `${SHOTS}/${theme}-${size.name}-closed.png` });
      await anon.close();

      // Open cabinet, then the expanded drawer.
      const context = await signedIn(browser, baseURL!, options);
      await setTheme(context, baseURL!, theme);
      const page = await calendarPage(context);
      await page.waitForTimeout(600);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
      await page.screenshot({ path: `${SHOTS}/${theme}-${size.name}-open.png` });
      await drawer(page, 1).click();
      await expect(page.getByTestId("day-stage")).toHaveAttribute("data-ready", "true");
      await page.waitForTimeout(350);
      await page.screenshot({ path: `${SHOTS}/${theme}-${size.name}-expanded.png` });
      await context.close();
    }
  }

  // Locked drawers (the season has not started for this calendar).
  await adminRpc("admin_link_recipient", { p_user_id: userId, p_calendar_id: LOCKED_CAL });
  for (const theme of THEMES) {
    const context = await signedIn(browser, baseURL!, { viewport: { width: 1440, height: 900 } });
    await setTheme(context, baseURL!, theme);
    const page = await calendarPage(context);
    await expect(drawer(page, 1)).toHaveAttribute("data-state", "locked");
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${SHOTS}/${theme}-1440-locked.png` });
    await context.close();
  }
  await adminRpc("admin_link_recipient", { p_user_id: userId, p_calendar_id: OPEN_CAL });
});
