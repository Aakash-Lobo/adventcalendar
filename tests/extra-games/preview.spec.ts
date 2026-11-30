import { expect, test, type Page } from "@playwright/test";

// The six extra games, played in the /dev/extra-games preview with the neutral
// fixtures. Run: npm run build && npx playwright test --config playwright.extra-games.config.ts

const GAMES = ["loves-me", "photo-memory", "jigsaw", "love-calculator", "letter", "cassette"] as const;
type Game = (typeof GAMES)[number];
const THEMES = ["forest-gold", "ivory-gold", "burgundy-gold", "midnight-gold"];

async function open(page: Page, game: Game, query = "") {
  const errors: string[] = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(e.message));
  // Always the neutral fixtures, even when content/private/extra-games has your own versions.
  await page.goto(`/dev/extra-games?game=fixtures/${game}${query}`);
  await expect(page.getByTestId("extra-game")).toHaveAttribute("data-game", game);
  await expect(page.getByTestId("game-loading")).toHaveCount(0);
  return errors;
}

const done = (page: Page) => page.getByTestId("extra-game-done");

/** Plays each game to completion with ordinary taps and clicks. */
const SOLVE: Record<Game, (page: Page) => Promise<void>> = {
  async "loves-me"(page) {
    const petals = page.locator("[data-petal]");
    const total = await petals.count();
    for (let i = 0; i < total; i++) {
      await page.locator(`[data-petal="${i}"]`).click();
      if (i < total - 1) await expect(page.getByTestId("loves-me-phrase")).toHaveText(i % 2 ? "Loves me not…" : "Loves me…");
    }
    await expect(page.getByTestId("loves-me-phrase")).toHaveText("Loves me!");
  },
  async "photo-memory"(page) {
    const cards = page.locator("[data-pair]");
    const pairs = await cards.evaluateAll((els) => els.map((e) => Number((e as HTMLElement).dataset.pair)));
    const seen = new Set<number>();
    for (const [i, pair] of pairs.entries()) {
      if (seen.has(pair)) continue;
      seen.add(pair);
      await cards.nth(i).click();
      await cards.nth(pairs.indexOf(pair, i + 1)).click();
      await expect(cards.nth(i)).toHaveAttribute("data-matched", "true");
    }
  },
  async jigsaw(page) {
    const total = await page.locator("[data-slot]").count();
    for (let p = 0; p < total; p++) {
      await page.locator(`[data-piece="${p}"]`).click();
      await page.locator(`[data-slot="${p}"] button`).click();
      const piece = page.locator(`[data-slot="${p}"] [data-piece="${p}"]`);
      await expect(piece).toBeVisible();
      if ((await piece.getAttribute("data-rotation")) !== "0") {
        await piece.click(); // pick it up…
        for (let turns = Number(await piece.getAttribute("data-rotation")); turns % 4 !== 0; turns++) await piece.click(); // …and tap to turn
        await piece.press("Escape"); // put it down
      }
      await expect(piece).toHaveAttribute("data-rotation", "0");
    }
  },
  async "love-calculator"(page) {
    await page.getByTestId("calc-go").click();
    await expect(page.getByTestId("calc-score")).toHaveText("101%", { timeout: 10_000 });
  },
  async letter(page) {
    await page.getByTestId("letter-open").click();
    await expect(page.getByTestId("envelope")).toHaveAttribute("data-phase", "open", { timeout: 5_000 });
    await expect(page.getByTestId("letter-sheet")).toContainText("Dear Recipient,");
  },
  async cassette(page) {
    await page.getByTestId("cassette-play").click();
    await expect(page.getByTestId("cassette-state")).toHaveAttribute("data-state", "playing");
    expect(await page.locator("audio").evaluate((a: HTMLAudioElement) => a.paused)).toBe(false);
    // Jump close to the end rather than listening to the whole tape.
    await page.locator("audio").evaluate(async (a: HTMLAudioElement) => {
      if (!Number.isFinite(a.duration)) await new Promise((r) => a.addEventListener("loadedmetadata", r, { once: true }));
      a.currentTime = Math.max(0, a.duration - 0.3);
    });
    await expect(page.getByTestId("cassette-state")).toHaveAttribute("data-state", "ended", { timeout: 5_000 });
  },
};

for (const game of GAMES) {
  test.describe(game, () => {
    test("completes, replays, and records the completion", async ({ page }) => {
      const errors = await open(page, game);
      await SOLVE[game](page);
      await expect(done(page)).toBeVisible({ timeout: 10_000 });
      await expect(page.getByTestId("preview-log")).toContainText(`completed ${game}`);

      // Play again remounts a fresh round that can be completed again.
      await page.getByRole("button", { name: "Play again" }).click();
      await expect(done(page)).toHaveCount(0);
      await SOLVE[game](page);
      await expect(done(page)).toBeVisible({ timeout: 10_000 });
      await expect(page.getByTestId("preview-log").locator("li")).toHaveCount(2);

      await page.getByRole("button", { name: "Read your message" }).click();
      await expect(page.getByTestId("preview-message")).toBeVisible();
      expect(errors).toEqual([]);
    });

    test("can be skipped straight to the message", async ({ page }) => {
      await open(page, game);
      await page.getByRole("button", { name: "Skip to message" }).click();
      await expect(page.getByTestId("preview-message")).toBeVisible();
      await expect(page.getByTestId("preview-log")).toContainText(`skipped ${game}`);
    });

    test("fits the screen with comfortable targets in every theme", async ({ page }) => {
      for (const theme of THEMES) {
        await open(page, game, `&theme=${theme}`);
        await expect(page.locator(`div[data-theme="${theme}"]`)).toBeVisible();
        const layout = await page.evaluate(() => {
          const game = document.querySelector("[data-testid=extra-game]")!;
          const buttons = [...game.querySelectorAll<HTMLElement>("button, [role=button], input")].filter((b) => b.getClientRects().length);
          const sizes = buttons.map((b) => b.getBoundingClientRect()).map((r) => Math.min(r.width, r.height));
          const texts = [...game.querySelectorAll<HTMLElement>("p, li, label, button")].map((e) => parseFloat(getComputedStyle(e).fontSize));
          return {
            overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
            smallestTarget: Math.min(...sizes),
            smallestText: Math.min(...texts),
          };
        });
        expect(layout.overflow, theme).toBeLessThanOrEqual(0);
        expect(layout.smallestTarget, theme).toBeGreaterThanOrEqual(44);
        expect(layout.smallestText, theme).toBeGreaterThanOrEqual(13);
      }
    });
  });
}

test.describe("keyboard", () => {
  test("loves me: petals are picked with Enter and focus stays on the flower", async ({ page }) => {
    await open(page, "loves-me");
    await page.locator('[data-petal="0"]').focus();
    const total = await page.locator("[data-petal]").count();
    for (let i = 0; i < total; i++) await page.keyboard.press("Enter");
    await expect(done(page)).toBeVisible();
  });

  test("photo memory: arrows move between cards and Enter turns them", async ({ page }) => {
    await open(page, "photo-memory");
    const cards = page.locator("[data-pair]");
    await cards.first().focus();
    await page.keyboard.press("ArrowRight");
    await expect(cards.nth(1)).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await expect(cards.nth(5)).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(cards.nth(5)).toHaveAttribute("data-up", "true");
  });

  test("jigsaw: select, place, and turn pieces with the keyboard", async ({ page }) => {
    await open(page, "jigsaw");
    const total = await page.locator("[data-slot]").count();
    for (let p = 0; p < total; p++) {
      await page.locator(`[data-piece="${p}"]`).focus();
      await page.keyboard.press("Enter");
      await page.locator(`[data-slot="${p}"] button`).focus();
      await page.keyboard.press("Enter");
      const piece = page.locator(`[data-slot="${p}"] [data-piece="${p}"]`);
      await piece.focus();
      while ((await piece.getAttribute("data-rotation")) !== "0") await page.keyboard.press("r");
    }
    await expect(done(page)).toBeVisible();
  });
});

test.describe("details", () => {
  test("photo memory shows a pair's caption when it is found", async ({ page }) => {
    await open(page, "photo-memory");
    const cards = page.locator("[data-pair]");
    const pairs = await cards.evaluateAll((els) => els.map((e) => Number((e as HTMLElement).dataset.pair)));
    await cards.nth(pairs.indexOf(0)).click();
    await cards.nth(pairs.lastIndexOf(0)).click();
    await expect(page.getByTestId("memory-caption")).toHaveText("A caption appears when this pair is found.");
    // The photo may still be loading on a busy machine, so wait for it rather than reading it once.
    await expect.poll(() => page.locator("[data-pair] img").first().evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(0);
  });

  test("photo memory hint briefly shows a pair", async ({ page }) => {
    await open(page, "photo-memory");
    await page.getByRole("button", { name: "Hint" }).click();
    await expect(page.locator("[data-peek]")).toHaveCount(2);
    await expect(page.locator("[data-peek]")).toHaveCount(0, { timeout: 3_000 });
  });

  test("jigsaw is 4×4, and tapping a picked-up piece turns it clockwise", async ({ page }) => {
    await open(page, "jigsaw");
    await expect(page.locator("[data-slot]")).toHaveCount(16);
    const piece = page.getByTestId("jigsaw-tray").locator("[data-piece]").first();
    const angle = () => piece.locator("span").first().evaluate((s) => parseFloat(getComputedStyle(s).rotate) || 0);
    await piece.click();
    await expect(piece).toHaveAttribute("data-selected", "true");
    const before = Number(await piece.getAttribute("data-rotation"));
    const start = await angle();
    for (let i = 1; i <= 4; i++) {
      await piece.click();
      await expect(piece).toHaveAttribute("data-rotation", String((before + i) % 4));
      await expect(piece).toHaveAttribute("data-selected", "true"); // still picked up
      await expect.poll(angle).toBe(start + i * 90); // always clockwise, never back
    }
  });

  test("jigsaw Hint shows the whole picture for a moment, then waits before it can be used again", async ({ page }) => {
    await open(page, "jigsaw");
    const hint = page.getByTestId("jigsaw-hint");
    const picture = page.getByTestId("jigsaw-board").locator("[data-on]");
    await expect(hint).toHaveText("Hint");
    await hint.click();
    await expect(picture).toHaveCount(1);
    expect(await picture.evaluate((s) => getComputedStyle(s).zIndex)).toBe("5"); // over the pieces
    await expect(hint).toBeDisabled(); // no spamming
    await expect(hint).toHaveText(/^Hint in \d+s$/);
    await expect(picture).toHaveCount(0, { timeout: 4_000 }); // hides again after ~3 s
    await expect(hint).toBeDisabled();
    await expect(hint).toBeEnabled({ timeout: 16_000 });
    await expect(hint).toHaveText("Hint");
  });

  test("jigsaw: right-click turns a piece", async ({ page, isMobile }) => {
    test.skip(isMobile, "right-click is a desktop control");
    await open(page, "jigsaw");
    const piece = page.getByTestId("jigsaw-tray").locator("[data-piece]").first();
    const before = Number(await piece.getAttribute("data-rotation"));
    await piece.click({ button: "right" });
    await expect(piece).toHaveAttribute("data-rotation", String((before + 1) % 4));
  });

  test("jigsaw pieces can be dragged onto the board and back", async ({ page, isMobile }) => {
    test.skip(isMobile, "mouse drag");
    await open(page, "jigsaw");
    const piece = page.getByTestId("jigsaw-tray").locator("[data-piece]").first();
    const id = await piece.getAttribute("data-piece");
    await piece.dragTo(page.locator('[data-slot="4"]'));
    await expect(page.locator(`[data-slot="4"] [data-piece="${id}"]`)).toBeVisible();
    await page.locator(`[data-slot="4"] [data-piece="${id}"]`).dragTo(page.getByTestId("jigsaw-tray"), { targetPosition: { x: 8, y: 8 } });
    await expect(page.getByTestId("jigsaw-tray").locator(`[data-piece="${id}"]`)).toBeVisible();
  });

  test("love calculator needs both names and breaks the scale above 100", async ({ page }) => {
    await open(page, "love-calculator");
    await page.getByLabel("Second name").fill("");
    await expect(page.getByTestId("calc-go")).toBeDisabled();
    await page.getByLabel("Second name").fill("Anyone");
    await page.getByTestId("calc-go").click();
    await expect(page.getByTestId("calc-result")).toHaveAttribute("data-broken", "true", { timeout: 10_000 });
    await expect(page.getByTestId("calc-result")).toContainText("100+");
  });

  test("the letter rises out of the envelope and folds back in, even after it is done", async ({ page }) => {
    await open(page, "letter");
    const stage = page.getByTestId("envelope");
    const sheet = page.getByTestId("letter-sheet");
    const top = async () => (await sheet.boundingBox())!.y - (await stage.locator("> div").first().boundingBox())!.y;

    await expect(stage).toHaveAttribute("data-ready", "true");
    expect(await top()).toBeGreaterThan(0); // tucked inside the envelope from the first frame
    await page.getByTestId("letter-open").click();
    await expect(stage).toHaveAttribute("data-flap", "open");
    await expect(stage).toHaveAttribute("data-phase", "open", { timeout: 5_000 });
    await expect(done(page)).toBeVisible();
    await expect.poll(top).toBeLessThan(0); // risen above the envelope

    await page.getByRole("button", { name: "Fold it back" }).click();
    await expect(stage).toHaveAttribute("data-phase", "lowering");
    await expect(stage).toHaveAttribute("data-flap", "open"); // the flap waits for the letter
    await expect(stage).toHaveAttribute("data-phase", "closed", { timeout: 5_000 });
    await expect(stage).toHaveAttribute("data-flap", "closed");
    await expect.poll(top).toBeGreaterThan(0);
    await expect(page.getByTestId("letter-open")).toBeEnabled();

    // It can be opened again.
    await page.getByTestId("letter-open").click();
    await expect(stage).toHaveAttribute("data-phase", "open", { timeout: 5_000 });
  });

  test("the tape can be played again after it ends", async ({ page }) => {
    await open(page, "cassette");
    await SOLVE.cassette(page);
    await expect(done(page)).toBeVisible();
    await page.getByTestId("cassette-play").click();
    await expect(page.getByTestId("cassette-state")).toHaveAttribute("data-state", "playing");
  });

  test("cassette pauses and stops", async ({ page }) => {
    await open(page, "cassette");
    await page.getByTestId("cassette-play").click();
    await expect(page.getByTestId("cassette-state")).toHaveAttribute("data-state", "playing");
    await page.getByTestId("cassette-pause").click();
    await expect(page.getByTestId("cassette-state")).toHaveAttribute("data-state", "paused");
    await page.getByTestId("cassette-stop").click();
    await expect(page.getByTestId("cassette-state")).toHaveAttribute("data-state", "stopped");
    expect(await page.locator("audio").evaluate((a: HTMLAudioElement) => [a.paused, a.currentTime])).toEqual([true, 0]);
  });

  test("audio stops when the game is skipped", async ({ page }) => {
    await open(page, "cassette");
    await page.getByTestId("cassette-play").click();
    await expect(page.getByTestId("cassette-state")).toHaveAttribute("data-state", "playing");
    const audio = await page.locator("audio").elementHandle();
    await page.getByRole("button", { name: "Skip to message" }).click();
    expect(await audio!.evaluate((a: HTMLAudioElement) => a.paused)).toBe(true);
  });
});

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("the calculator and letter skip their animations", async ({ page }) => {
    await open(page, "love-calculator");
    await page.getByTestId("calc-go").click();
    await expect(done(page)).toBeVisible({ timeout: 1_500 });
    expect(await page.locator("[data-testid=calc-result] svg g").last().evaluate((g) => getComputedStyle(g).animationName)).toBe("none");

    await open(page, "letter");
    await page.getByTestId("letter-open").click();
    await expect(page.getByTestId("envelope")).toHaveAttribute("data-phase", "open", { timeout: 500 });
  });

  test("cassette reels stay still", async ({ page }) => {
    await open(page, "cassette");
    const spin = await page.locator("svg g g").first().evaluate((g) => getComputedStyle(g).animationName);
    expect(spin).toBe("none");
  });
});

test.describe("preview media route", () => {
  test("serves only referenced media, with byte ranges", async ({ request }) => {
    const png = await request.get("/dev/extra-games/media/fixtures/fixture-puzzle.png");
    expect(png.status()).toBe(200);
    expect(png.headers()["content-type"]).toBe("image/png");

    const part = await request.get("/dev/extra-games/media/fixtures/fixture-tape.wav", { headers: { Range: "bytes=0-99" } });
    expect(part.status()).toBe(206);
    expect((await part.body()).length).toBe(100);

    for (const path of [
      "fixtures/..%2F..%2F..%2Fpackage.json",
      "fixtures/../../package.json",
      "fixtures/not-referenced.png",
      "fixtures/01-loves-me.yaml",
      "fixture-puzzle.png",
      "elsewhere/fixture-puzzle.png",
    ]) {
      expect((await request.get(`/dev/extra-games/media/${path}`)).status(), path).toBe(404);
    }
  });
});
