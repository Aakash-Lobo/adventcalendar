import { expect, test } from "@playwright/test";

test("home page renders generic content only", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Advent Calendar" })).toBeVisible();
  await expect(page.getByText("[Fixture]")).toHaveCount(0);
});

test("development fixture viewer is unavailable in the production build", async ({ request }) => {
  const res = await request.get("/dev/fixtures");
  expect(res.status()).toBe(404);
  expect(await res.text()).not.toContain("[Fixture]");
});

test("no horizontal overflow on the home page", async ({ page }) => {
  await page.goto("/");
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});
