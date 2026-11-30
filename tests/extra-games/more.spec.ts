import { expect, test, type Page } from "@playwright/test";

// The ten later extra games, played in the /dev/extra-games preview with the neutral
// fixtures. Run: npm run build && npx playwright test --config playwright.extra-games.config.ts

const GAMES = [
  "spin-wheel",
  "love-quiz",
  "newspaper",
  "escape-room",
  "tarot",
  "bouquet",
  "crossword",
  "fortune-cookies",
  "whack-a-mole",
  "password-vault",
] as const;
type Game = (typeof GAMES)[number];
const THEMES = ["forest-gold", "ivory-gold", "burgundy-gold", "midnight-gold"];

// What the fixtures expect.
const ESCAPE = [
  ["clock", "A clock!"],
  ["tree", "white"],
  ["gift", "four"],
] as const;
const CROSSWORD = [
  ["MERRY", "Jolly"],
  ["CHRISTMAS", "25 December"],
  ["TO", "Towards"],
  ["THE", "Definite article"],
  ["GIRL", "Young woman"],
  ["WHO", "Which person"],
  ["STOLE", "Took without asking"],
  ["MY", "Belonging to me"],
  ["HEART", "It beats"],
  ["FOREVER", "Always"],
] as const;

async function open(page: Page, game: Game, query = "") {
  const errors: string[] = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(`/dev/extra-games?game=fixtures/${game}${query}`);
  await expect(page.getByTestId("extra-game")).toHaveAttribute("data-game", game);
  await expect(page.getByTestId("game-loading")).toHaveCount(0);
  return errors;
}

const done = (page: Page) => page.getByTestId("extra-game-done");

async function typeWord(page: Page, answer: string, clue: string) {
  await page.getByTestId("cross-clue").filter({ hasText: clue }).click();
  await page.keyboard.type(answer);
}

/** Plays each game to completion with ordinary taps, clicks and typing. */
const SOLVE: Record<Game, (page: Page) => Promise<void>> = {
  async "spin-wheel"(page) {
    const spin = page.getByTestId("wheel-spin");
    while (await spin.count()) {
      await expect(spin).toBeEnabled({ timeout: 15_000 });
      await spin.click();
      await expect(page.getByTestId("wheel-result")).not.toBeEmpty({ timeout: 15_000 });
      if (await page.getByTestId("wheel-result").getByText("romantic").count()) break;
    }
  },
  async "love-quiz"(page) {
    while (!(await page.getByTestId("quiz-final").count())) {
      const question = await page.getByTestId("quiz-question").innerText();
      if (await page.getByTestId("quiz-yes").count()) {
        // "No" is pressed as a tap or key press would; it never moves the quiz on.
        await page.getByTestId("quiz-no").dispatchEvent("click");
        await expect(page.getByTestId("quiz-question")).toHaveText(question);
        await page.getByTestId("quiz-yes").click();
      } else {
        const options = page.getByTestId("quiz-option");
        for (let i = 0; i < (await options.count()) && !(await page.getByTestId("quiz-next").count()); i++) {
          await options.nth(i).click();
        }
      }
      const next = page.getByTestId("quiz-next");
      if (await next.count()) await next.click();
      await expect(page.getByTestId("quiz-question").or(page.getByTestId("quiz-final"))).not.toHaveText(question);
    }
  },
  async newspaper(page) {
    await expect(page.getByTestId("newspaper")).toHaveAttribute("data-landed", "true", { timeout: 5_000 });
    await page.getByTestId("news-insert").click();
    await expect(page.getByTestId("news-note")).toContainText("tucked inside the paper");
  },
  async "escape-room"(page) {
    for (const [object, answer] of ESCAPE) {
      await page.locator(`[data-object="${object}"]`).click();
      await page.getByTestId("escape-answer-input").fill(answer);
      await page.getByTestId("escape-answer-submit").click();
      await expect(page.locator(`[data-object="${object}"]`)).toHaveAttribute("data-solved", "true");
    }
    await page.locator('[data-object="door"]').click();
    await page.getByTestId("escape-code-input").fill("214");
    await page.getByTestId("escape-code-submit").click();
    await expect(page.getByTestId("escape-message")).toContainText("behind the door");
  },
  async tarot(page) {
    for (let n = 1; n <= 3; n++) {
      await page.locator("[data-back]").first().click();
      await expect(page.getByTestId("tarot-card")).toHaveCount(n);
    }
  },
  async bouquet(page) {
    const total = await page.locator("[data-flower]").count();
    for (let i = 0; i < total; i++) {
      await page.locator(`[data-flower="${i}"]`).click();
      await expect(page.getByTestId("bouquet-tag")).toBeVisible();
    }
    await page.getByRole("button", { name: "Close" }).click();
    await expect(page.getByTestId("bouquet-note")).toBeVisible();
  },
  async crossword(page) {
    for (const [answer, clue] of CROSSWORD) await typeWord(page, answer, clue);
    await expect(page.getByTestId("cross-sentence")).toHaveText("MERRY CHRISTMAS TO THE GIRL WHO STOLE MY HEART FOREVER");
  },
  async "fortune-cookies"(page) {
    const total = await page.locator("[data-cookie]").count();
    for (let n = 1; n <= total; n++) {
      await page.locator("[data-cookie]:not([data-gone])").first().click();
      await expect(page.getByTestId("cookies-left")).toContainText(String(total - n));
    }
    await expect(page.getByTestId("fortune")).toHaveAttribute("data-golden", "true");
  },
  async "whack-a-mole"(page) {
    await page.getByTestId("whack-start").click();
    while (!(await page.getByTestId("game-progress").innerText()).startsWith("4 of 4")) {
      const up = page.locator("[data-up]");
      await up.first().waitFor({ timeout: 10_000 });
      await up.first().dispatchEvent("pointerdown", { pointerType: "touch", button: 0 });
    }
  },
  async "password-vault"(page) {
    for (const answer of ["four", "Winter", "mistle toe"]) {
      await page.getByTestId("vault-answer-input").fill(answer);
      await page.getByTestId("vault-answer-submit").click();
    }
    await expect(page.getByTestId("vault-message")).toContainText("inside the vault");
  },
};

for (const game of GAMES) {
  test.describe(game, () => {
    if (game === "spin-wheel") test.slow(); // four full spins, twice

    test("completes, replays, and records the completion", async ({ page }) => {
      const errors = await open(page, game);
      await SOLVE[game](page);
      await expect(done(page)).toBeVisible({ timeout: 10_000 });
      await expect(page.getByTestId("preview-log")).toContainText(`completed ${game}`);

      await page.getByRole("button", { name: "Play again" }).click();
      await expect(done(page)).toHaveCount(0);
      await SOLVE[game](page);
      await expect(done(page)).toBeVisible({ timeout: 10_000 });
      await expect(page.getByTestId("preview-log").locator("li")).toHaveCount(2);

      await page.getByRole("button", { name: "Read your message" }).click();
      await expect(page.getByTestId("preview-message")).toBeVisible();
      expect(errors).toEqual([]);
    });

    test("completes with reduced motion", async ({ page }) => {
      const errors = await open(page, game, "&reduced=1");
      await SOLVE[game](page);
      await expect(done(page)).toBeVisible({ timeout: 10_000 });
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
        await open(page, game, `&theme=${theme}&reduced=1`);
        await expect(page.locator(`div[data-theme="${theme}"]`)).toBeVisible();
        const layout = await page.evaluate(() => {
          const game = document.querySelector("[data-testid=extra-game]")!;
          const shown = (el: Element) => el.getClientRects().length && getComputedStyle(el).opacity !== "0";
          const targets = [...game.querySelectorAll<HTMLElement>("button, [role=button], input")].filter(shown);
          const sizes = targets.map((b) => b.getBoundingClientRect()).map((r) => Math.min(r.width, r.height));
          const texts = [...game.querySelectorAll<HTMLElement>("p, li, label, button")].filter(shown);
          return {
            overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
            smallestTarget: Math.min(...sizes),
            smallestText: Math.min(...texts.map((e) => parseFloat(getComputedStyle(e).fontSize))),
          };
        });
        expect(layout.overflow, theme).toBeLessThanOrEqual(0);
        expect(layout.smallestTarget, theme).toBeGreaterThanOrEqual(44);
        expect(layout.smallestText, theme).toBeGreaterThanOrEqual(13);
      }
    });
  });
}

test.describe("details", () => {
  test("the wheel lands on the slices in order, removes each, and never lands on a decoy", async ({ page }) => {
    await open(page, "spin-wheel", "&reduced=1");
    await expect(page.locator("[data-slice]")).toHaveCount(8);
    for (const [n, label] of ["Socks", "Dishes", "A song", "Forever"].entries()) {
      await expect(page.getByTestId("wheel-spin")).toBeEnabled({ timeout: 10_000 });
      await page.getByTestId("wheel-spin").click();
      await expect(page.getByTestId("wheel-result")).toContainText(`It landed on: ${label}`, { timeout: 10_000 });
      if (n < 3) await expect(page.locator("[data-slice]")).toHaveCount(7 - n, { timeout: 10_000 });
    }
    await expect(page.locator("[data-decoy]")).toHaveCount(4);
    await expect(done(page)).toBeVisible({ timeout: 10_000 });
  });

  test("the quiz's No never answers, whatever it does instead", async ({ page }) => {
    await open(page, "love-quiz");
    await page.getByTestId("quiz-option").first().click();
    await page.getByTestId("quiz-next").click();
    // Run: it jumps somewhere else each time.
    const no = page.getByTestId("quiz-no");
    for (let i = 0; i < 4; i++) await no.dispatchEvent("click");
    await expect(page.getByTestId("game-progress")).toHaveText("Question 2 of 6");
    await expect(page.getByTestId("quiz-feedback")).toHaveText("That button seems to be broken.");
    await page.getByTestId("quiz-yes").click();
    // A wrong option is crossed out; the right one moves on.
    await page.getByTestId("quiz-option").first().click();
    await expect(page.getByTestId("quiz-option").first()).toHaveAttribute("data-state", "tried");
    await expect(page.getByTestId("quiz-next")).toHaveCount(0);
    await page.getByTestId("quiz-option").nth(1).click();
    await page.getByTestId("quiz-next").click();
    // Plead: it begs, then turns into a Yes.
    await no.click();
    await expect(no).toHaveText("Are you sure?");
    await no.click();
    await no.click();
    await expect(page.getByTestId("game-progress")).toHaveText("Question 4 of 6");
    await no.click(); // now it says yes
    await expect(page.getByTestId("game-progress")).toHaveText("Question 5 of 6");
  });

  test("the escape room shakes off wrong answers and a wrong door code", async ({ page }) => {
    await open(page, "escape-room");
    await page.locator('[data-object="clock"]').press("Enter");
    await page.getByTestId("escape-answer-input").fill("teapot");
    await page.getByTestId("escape-answer-submit").click();
    await expect(page.getByTestId("escape-answer")).toContainText("Not quite. Try again.");
    await page.getByRole("button", { name: "Clue" }).click();
    await expect(page.getByTestId("escape-answer-clue")).toContainText("Look at the wall.");
    await page.getByTestId("escape-back").click();
    await expect(page.locator('[data-object="clock"]')).toBeFocused();
    await page.locator('[data-object="door"]').click();
    await page.getByTestId("escape-code-input").fill("999");
    await page.getByTestId("escape-code-submit").click();
    await expect(page.getByTestId("escape-code")).toContainText("Not quite. Try again.");
    await expect(page.getByTestId("escape-message")).toHaveCount(0);
  });

  test("the vault lights one lamp per lock", async ({ page }) => {
    await open(page, "password-vault");
    await page.getByTestId("vault-answer-input").fill("5");
    await page.getByTestId("vault-answer-submit").click();
    await expect(page.locator("[data-on]")).toHaveCount(0);
    await page.getByTestId("vault-answer-input").fill("4");
    await page.getByTestId("vault-answer-submit").click();
    await expect(page.locator("[data-on]")).toHaveCount(1);
    await expect(page.getByTestId("vault-step")).toHaveText("Lock 2 of 2");
  });

  test("the crossword checks letters and fills the sentence word by word", async ({ page }) => {
    await open(page, "crossword");
    await typeWord(page, "MERRY", "Jolly");
    await typeWord(page, "GIRQ", "Young woman");
    await page.getByTestId("cross-check").click();
    await expect(page.locator("[data-wrong]")).toHaveCount(1);
    await expect(page.getByTestId("cross-sentence")).toContainText("MERRY");
    await expect(page.getByTestId("cross-sentence")).not.toContainText("GIRL");
    await page.keyboard.press("Backspace");
    await page.keyboard.type("L");
    await expect(page.locator("[data-wrong]")).toHaveCount(0);
    await expect(page.getByTestId("cross-sentence")).toContainText("GIRL");
    await expect(page.getByTestId("game-progress")).toHaveText("2 of 10 words");
    await page.getByTestId("cross-hint").click();
    await expect(page.locator("[data-cell] span:last-child:not(:empty)")).toHaveCount(10);
  });

  test("whack-a-mole: misses do nothing and found messages collect", async ({ page }) => {
    await open(page, "whack-a-mole");
    await page.getByTestId("whack-start").click();
    await page.locator("[data-up]").waitFor();
    await page.locator("[data-testid=whack-hole]:not([data-up])").first().dispatchEvent("pointerdown", { pointerType: "touch" });
    await expect(page.getByTestId("game-progress")).toHaveText("0 of 4 found");
    await page.locator("[data-up]").dispatchEvent("pointerdown", { pointerType: "touch" });
    await expect(page.getByTestId("game-progress")).toHaveText("1 of 4 found");
    await expect(page.getByTestId("whack-toast")).toContainText("message");
  });

  test("the newspaper's stop-press note opens and folds away, and the paper stays readable", async ({ page }) => {
    await open(page, "newspaper", "&reduced=1");
    await page.getByTestId("news-insert").click();
    await expect(page.getByTestId("news-note")).toBeVisible();
    await expect(done(page)).toBeVisible();
    await page.getByRole("button", { name: "Fold the note away" }).click();
    await expect(page.getByTestId("news-note")).toHaveCount(0);
    await expect(page.getByTestId("news-insert")).toBeFocused();
  });
});
