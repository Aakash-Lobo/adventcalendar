import { randomBytes } from "node:crypto";
import { expect, test, type APIRequestContext, type Browser } from "@playwright/test";

/**
 * Login, session, and access-control tests through the real HTTP layer.
 * Desktop project only, to keep the number of sign-ins low.
 */
const PASSWORD = process.env.TEST_RECIPIENT_PASSWORD ?? "";
// One recipient account is shared, and "sign out everywhere" revokes all of
// its sessions, so these tests run in order in one worker (that test is last).
test.describe.configure({ mode: "default" });
test.beforeEach(({}, info) => test.skip(info.project.name !== "desktop", "auth tests run once"));
test.skip(!PASSWORD, "TEST_RECIPIENT_PASSWORD not set (npm run admin:recipient-password -- --save-test-password)");

/** A distinct client IP per test so throttling in one test cannot affect another. */
const freshIp = () => `10.${[1, 2, 3].map(() => randomBytes(1)[0]).join(".")}`;

async function login(request: APIRequestContext, baseURL: string, password: string, ip = freshIp()) {
  return request.post("/api/auth/login", {
    headers: { Origin: baseURL, "x-forwarded-for": ip },
    data: { password },
  });
}

async function signedInContext(browser: Browser, baseURL: string) {
  const context = await browser.newContext({ baseURL, extraHTTPHeaders: { "x-forwarded-for": freshIp() } });
  const res = await login(context.request, baseURL, PASSWORD);
  expect(res.status()).toBe(200);
  return context;
}

test("logged-out visitors get nothing protected", async ({ request, page }) => {
  for (const path of ["/api/calendar", "/api/days/1", "/api/days/3/media?file=fixture-photo-b.png"]) {
    const res = await request.get(path);
    expect(res.status(), path).toBe(401);
    expect(res.headers()["cache-control"]).toContain("no-store");
    expect(await res.text()).not.toContain("sample message");
  }
  await page.goto("/calendar");
  await expect(page).toHaveURL(/\/$/);
});

test("wrong password gets a generic error", async ({ request, baseURL }) => {
  const res = await login(request, baseURL!, "definitely-not-the-password");
  expect(res.status()).toBe(401);
  expect(await res.json()).toEqual({ error: "invalid_login" });
});

test("five failures block further attempts, even with the right password", async ({ request, baseURL }) => {
  const ip = freshIp();
  for (let i = 0; i < 5; i++) {
    expect((await login(request, baseURL!, `wrong-${i}`, ip)).status()).toBe(401);
  }
  const blocked = await login(request, baseURL!, PASSWORD, ip);
  expect(blocked.status()).toBe(401);
  expect(await blocked.json()).toEqual({ error: "invalid_login" });
});

test("mutations from another origin are rejected", async ({ request }) => {
  const noOrigin = await request.post("/api/auth/login", { data: { password: PASSWORD } });
  expect(noOrigin.status()).toBe(403);
  const evil = await request.post("/api/auth/login", {
    headers: { Origin: "https://evil.example" },
    data: { password: PASSWORD },
  });
  expect(evil.status()).toBe(403);
});

test("login via the form shows server-locked days, ignoring the device clock", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, extraHTTPHeaders: { "x-forwarded-for": freshIp() } });
  const page = await context.newPage();
  // Device clock moved to after Christmas: must not unlock anything.
  await page.clock.install({ time: new Date("2026-12-25T12:00:00Z") });
  await page.goto("/");
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Open your surprise" }).click();
  await expect(page).toHaveURL(/\/calendar$/);
  await expect(page.locator("button[data-day]")).toHaveCount(24);
  await expect(page.locator('button[data-day][data-state="locked"]')).toHaveCount(24);
  expect(await page.content()).not.toContain("Day 1 sample message");

  const cookies = await context.cookies();
  const auth = cookies.filter((c) => c.name.startsWith("sb-"));
  expect(auth.length).toBeGreaterThan(0);
  for (const c of auth) {
    expect(c.httpOnly).toBe(true);
    expect(c.sameSite).toBe("Lax");
    expect(c.expires - Date.now() / 1000).toBeLessThanOrEqual(7 * 24 * 3600 + 60);
  }

  const day = await context.request.get("/api/days/1");
  expect(day.status()).toBe(403);
  expect(Object.keys(await day.json()).sort()).toEqual(["day", "state", "unlockAt"]);
  expect((await context.request.get("/api/days/3/media?file=fixture-photo-b.png")).status()).toBe(403);
  await context.close();
});

test("signing out revokes the session, even if old cookies are replayed", async ({ browser, baseURL }) => {
  const context = await signedInContext(browser, baseURL!);
  expect((await context.request.get("/api/calendar")).status()).toBe(200);
  const stolen = await context.storageState();

  const out = await context.request.post("/api/auth/logout", { headers: { Origin: baseURL! }, data: {} });
  expect(out.status()).toBe(200);
  expect((await context.request.get("/api/calendar")).status()).toBe(401);

  const replay = await browser.newContext({ baseURL, storageState: stolen });
  expect((await replay.request.get("/api/calendar")).status()).toBe(401);
  await replay.close();
  await context.close();
});

test("sign out everywhere ends sessions on other devices", async ({ browser, baseURL }) => {
  const phone = await signedInContext(browser, baseURL!);
  const laptop = await signedInContext(browser, baseURL!);
  expect((await phone.request.get("/api/calendar")).status()).toBe(200);
  expect((await laptop.request.get("/api/calendar")).status()).toBe(200);

  await laptop.request.post("/api/auth/logout", { headers: { Origin: baseURL! }, data: { everywhere: true } });
  expect((await laptop.request.get("/api/calendar")).status()).toBe(401);
  expect((await phone.request.get("/api/calendar")).status()).toBe(401);
  await phone.close();
  await laptop.close();
});
