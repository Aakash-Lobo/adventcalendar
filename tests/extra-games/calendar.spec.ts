import { expect, test, type Page } from "@playwright/test";

// The six calendar games, shown in the same /dev/extra-games preview from the day files in
// content/fixtures (no login or database). Run: npm run build && npx playwright test --config playwright.extra-games.config.ts

const DAYS = [
  [4, "memory"],
  [8, "trivia"],
  [12, "word"],
  [16, "hidden"],
  [20, "picture"],
  [21, "picture"],
  [23, "tree"],
] as const;
type Day = (typeof DAYS)[number][0];
const THEMES = ["forest-gold", "ivory-gold", "burgundy-gold", "midnight-gold"];
const PHRASE = "this is a sample fixture phrase";

async function open(page: Page, day: Day, query = "") {
  const errors: string[] = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(`/dev/extra-games?game=calendar/fixtures/day-${String(day).padStart(2, "0")}${query}`);
  await expect(page.getByTestId(`tab-calendar-${day}`)).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("game")).toBeVisible();
  await expect(page.getByTestId("game-loading")).toHaveCount(0);
  return errors;
}

const game = (page: Page) => page.getByTestId("game");
const done = (page: Page) => page.getByTestId("game-done");

async function solvePicture(page: Page) {
  const board = page.getByTestId("picture-board");
  for (let slot = 0; slot < 9; slot++) {
    const tile = Number(await board.locator(`[data-slot="${slot}"]`).getAttribute("data-tile"));
    if (tile === slot) continue;
    const from = await board.locator(`[data-tile="${slot}"]`).getAttribute("data-slot");
    await board.locator(`[data-slot="${slot}"]`).click();
    await board.locator(`[data-slot="${from}"]`).click();
    await expect(board.locator(`[data-slot="${slot}"]`)).toHaveAttribute("data-tile", String(slot));
  }
}

const SOLVE: Record<Day, (page: Page) => Promise<void>> = {
  async 4(page) {
    for (let pair = 0; pair < 4; pair++) {
      const cards = game(page).locator(`[data-pair="${pair}"]`);
      await cards.nth(0).click();
      await cards.nth(1).click();
      await expect(cards.nth(0)).toHaveAttribute("data-matched");
    }
  },
  async 8(page) {
    for (;;) {
      await page.getByTestId("trivia-options").locator("[data-answer]").click();
      const next = page.getByRole("button", { name: "Next question" });
      await expect(next.or(done(page))).toBeVisible();
      if (await done(page).count()) break;
      await next.click();
    }
  },
  async 12(page) {
    const placed = page.getByTestId("word-phrase").locator("button");
    while ((await placed.count()) > 0) await placed.first().click();
    for (const word of PHRASE.split(" ")) await page.getByTestId("word-bank").locator(`[data-word="${word}"]`).first().click();
  },
  async 16(page) {
    for (const id of ["heart", "bell", "candle", "mitten", "candy-cane", "gift"]) {
      const object = page.locator(`[data-object="${id}"]`);
      await object.click();
      await expect(object).toHaveAttribute("data-found");
    }
  },
  20: solvePicture,
  21: solvePicture,
  async 23(page) {
    const tray = page.getByTestId("tree-tray").locator("[data-ornament]");
    while ((await tray.count()) > 0) {
      await tray.first().click();
      await page.getByRole("button", { name: "Place the ornament here" }).first().click();
    }
    await page.getByRole("button", { name: "Finish decorating" }).click();
  },
};

for (const [day, type] of DAYS) {
  test.describe(`calendar ${type} (day ${day})`, () => {
    test("completes, replays, and records the completion", async ({ page }) => {
      const errors = await open(page, day);
      await SOLVE[day](page);
      await expect(done(page)).toBeVisible({ timeout: 10_000 });
      await expect(page.getByTestId("preview-log")).toContainText(`completed ${type} (day ${day})`);

      await page.getByRole("button", { name: "Play again" }).click();
      await expect(done(page)).toHaveCount(0);
      await SOLVE[day](page);
      await expect(done(page)).toBeVisible({ timeout: 10_000 });
      await expect(page.getByTestId("preview-log").locator("li")).toHaveCount(2);

      await page.getByRole("button", { name: "Read your message" }).click();
      await expect(page.getByTestId("preview-message")).toBeVisible();
      expect(errors).toEqual([]);
    });

    test("can be skipped straight to the message", async ({ page }) => {
      await open(page, day);
      await page.getByRole("button", { name: "Skip to message" }).click();
      await expect(page.getByTestId("preview-message")).toBeVisible();
      await expect(page.getByTestId("preview-log")).toContainText(`skipped ${type} (day ${day})`);
    });

    test("fits the screen in every theme, with reduced motion", async ({ page }) => {
      for (const theme of THEMES) {
        const errors = await open(page, day, `&theme=${theme}&reduced=1`);
        await expect(page.locator(`div[data-theme="${theme}"]`)).toBeVisible();
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        expect(overflow, theme).toBeLessThanOrEqual(0);
        expect(errors, theme).toEqual([]);
      }
    });
  });
}

test.describe("calendar game photos", () => {
  test("memory and picture puzzle show the day's photos from the preview", async ({ page }) => {
    await open(page, 4);
    const photos = game(page).locator("img");
    await expect(photos.first()).toHaveAttribute("src", /\/dev\/extra-games\/media\/calendar\/fixtures\/fixture-photo-/);
    await expect(photos).toHaveCount(4); // two photos, each on two cards
    await expect.poll(() => photos.evaluateAll((imgs) => imgs.every((i) => (i as HTMLImageElement).naturalWidth > 0))).toBe(true);

    await open(page, 20);
    await expect(game(page).locator('img[src*="fixture-photo-a.png"]').first()).toBeAttached();
  });

  test("the media route serves only files a calendar day names", async ({ request }) => {
    expect((await request.get("/dev/extra-games/media/calendar/fixtures/fixture-photo-a.png")).status()).toBe(200);
    expect((await request.get("/dev/extra-games/media/calendar/fixtures/not-there.png")).status()).toBe(404);
    expect((await request.get("/dev/extra-games/media/calendar/fixtures/..%2Fcalendar.yaml")).status()).toBe(404);
    expect((await request.get("/dev/extra-games/media/calendar/nowhere/fixture-photo-a.png")).status()).toBe(404);
  });
});
