import { randomBytes } from "node:crypto";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import { parse } from "yaml";
import { parseSimulatedNow, previewCalendarId, previewContent } from "../../scripts/lib/publish";

/**
 * Phase 6: a second fictional couple personalizes the calendar with only
 * settings, Markdown, and media files, previewed through the real app with a
 * simulated date (noon on December 12). Temporarily links the shared recipient
 * to the preview calendar, then links it back to the fixture calendar.
 */
const PASSWORD = process.env.TEST_RECIPIENT_PASSWORD ?? "";
const EMAIL = process.env.RECIPIENT_ACCOUNT_EMAIL ?? "";
test.skip(!PASSWORD || !process.env.SUPABASE_SECRET_KEY, "needs TEST_RECIPIENT_PASSWORD and SUPABASE_SECRET_KEY");
test.describe.configure({ mode: "serial" });

const FIXTURE_CAL = (parse(readFileSync("content/fixtures/calendar.yaml", "utf8")) as { calendarId: string }).calendarId;
const BASE = `e2e-couple-${randomBytes(4).toString("hex")}`;
const PREVIEW = previewCalendarId(BASE);
const admin = createClient(process.env.SUPABASE_URL ?? "", process.env.SUPABASE_SECRET_KEY ?? "", {
  auth: { persistSession: false, autoRefreshToken: false },
});
let userId = "";
let dir = "";
let context: BrowserContext;
let page: Page;

const freshIp = () => `10.${[1, 2, 3].map(() => randomBytes(1)[0]).join(".")}`;
const drawer = (day: number) => page.locator(`button[data-day="${day}"]`);
const stage = () => page.getByTestId("day-stage");

test.beforeAll(async () => {
  const users = await admin.auth.admin.listUsers({ perPage: 1000 });
  const user = users.data.users.find((u) => u.email?.toLowerCase() === EMAIL.toLowerCase());
  if (!user) throw new Error("Recipient account not found; run npm run admin:recipient-password first");
  userId = user.id;

  dir = mkdtempSync(path.join(tmpdir(), "advent-couple-"));
  cpSync("content/examples/second-couple", dir, { recursive: true });
  const yamlPath = path.join(dir, "calendar.yaml");
  writeFileSync(yamlPath, readFileSync(yamlPath, "utf8").replace(/^calendarId: .*$/m, `calendarId: ${BASE}`));

  await previewContent(admin, dir, {
    simulatedNow: parseSimulatedNow({ day: "12" }, 2026, "America/Toronto"),
    hideDrafts: true,
    recipientUserId: userId,
  });
});

test.afterAll(async () => {
  if (userId) await admin.rpc("admin_link_recipient", { p_user_id: userId, p_calendar_id: FIXTURE_CAL });
  const bucket = admin.storage.from("calendar-media");
  for (const folder of (await bucket.list(PREVIEW)).data ?? []) {
    const files = (await bucket.list(`${PREVIEW}/${folder.name}`)).data ?? [];
    if (files.length) await bucket.remove(files.map((f) => `${PREVIEW}/${folder.name}/${f.name}`));
  }
  await admin.rpc("admin_delete_calendar", { p_id: PREVIEW });
  if (dir) rmSync(dir, { recursive: true, force: true });
});

test("the couple's settings shape the calendar: title, theme, lettering, and text", async ({ browser, baseURL }) => {
  context = await browser.newContext({ baseURL, extraHTTPHeaders: { "x-forwarded-for": freshIp() } });
  const res = await context.request.post("/api/auth/login", { headers: { Origin: baseURL! }, data: { password: PASSWORD } });
  expect(res.status()).toBe(200);
  page = await context.newPage();
  await page.goto("/calendar");
  await page.getByRole("button", { name: "Skip intro" }).click({ timeout: 3000 }).catch(() => undefined);
  await expect(page.locator("[data-intro]")).toHaveCount(0);

  await expect(page.getByRole("heading", { level: 1 })).toHaveText("[Example] Mira & Teo's Advent");
  await expect(page.locator("div[data-theme]").first()).toHaveAttribute("data-theme", "midnight-gold");
  // Panel lettering "{recipient}" / "{creator}" filled from names in calendar.yaml.
  await expect(page.getByText("Mira", { exact: true })).toBeAttached();
  await expect(page.getByText("Teo", { exact: true })).toBeAttached();
  await expect(page.getByTestId("opened-count")).toHaveText("0 of 24 doors opened");
});

test("the simulated date decides which drawers are open", async () => {
  for (let n = 1; n <= 9; n++) await expect(drawer(n)).toHaveAttribute("data-state", "available");
  for (const n of [10, 11, 12]) await expect(drawer(n)).toHaveAttribute("data-state", "waiting");
  for (const n of [13, 18, 24]) await expect(drawer(n)).toHaveAttribute("data-state", "locked");
});

test("Markdown messages render as formatting, never as raw markup", async () => {
  await drawer(1).click();
  const message = stage().getByTestId("day-message");
  await expect(message.locator("strong")).toHaveText("one small thing");
  await expect(message.locator("em")).toHaveText("Open one a day — no peeking.");
  await expect(message).not.toContainText("**");
  await stage().getByRole("button", { name: "Back to calendar" }).click();
  await expect(page.getByTestId("opened-count")).toHaveText("1 of 24 doors opened");

  await drawer(9).click();
  await expect(stage().getByTestId("day-message").locator("ol > li")).toHaveCount(3);
  await expect(stage().getByTestId("day-message").locator("blockquote")).toContainText("[Example] A quoted line");

  // The couple's audio clip arrives through a private signed URL and plays (muted for the test).
  const audio = stage().locator("audio");
  await expect(audio).toHaveAttribute("aria-label", "[Example] A short synthetic chime");
  await expect(audio).toHaveAttribute("src", /\/calendar-media\/.*example-chime\.mp3\?token=/);
  const played = await audio.evaluate(async (el: HTMLAudioElement) => {
    el.muted = true;
    await el.play();
    await new Promise((r) => setTimeout(r, 400));
    el.pause();
    return { duration: el.duration, currentTime: el.currentTime, error: el.error?.code ?? null };
  });
  expect(played.error).toBeNull();
  expect(played.duration).toBeCloseTo(2.5, 0);
  expect(played.currentTime).toBeGreaterThan(0);
  await stage().getByRole("button", { name: "Back to calendar" }).click();
});

test("the couple's own photo and game content are used", async () => {
  await drawer(2).click();
  await expect(stage().getByRole("img", { name: "Synthetic example image of warm concentric rings" })).toBeVisible();
  await expect(stage()).toContainText("[Example] A placeholder photo caption");
  await stage().getByRole("button", { name: "Back to calendar" }).click();

  await drawer(3).click();
  await expect(stage()).toHaveAttribute("data-phase", "activity");
  await expect(stage()).toContainText("[Example] Which city is in this calendar's timezone?");
  await stage().getByRole("button", { name: "Skip to message" }).click();
  // The poem keeps its line breaks.
  await expect(stage().getByTestId("day-message").locator("br")).toHaveCount(3);
  await stage().getByRole("button", { name: "Back to calendar" }).click();
});

test("an unpublished day shows only the couple's waiting note", async () => {
  await drawer(11).click();
  await expect(page.getByTestId("note")).toHaveText("[Example] Teo is still wrapping this one. Check back soon!");
  await expect(stage()).toHaveCount(0);
  expect((await context.request.get("/api/days/11")).status()).toBe(403);
  await expect(page.getByTestId("opened-count")).toHaveText("4 of 24 doors opened");
});
