import { defineConfig, devices } from "@playwright/test";

// Browser tests for the six extra games, kept apart from the main suite.
// They use the /dev/extra-games preview against the production build
// (`npm run build` first), with no login, database, or Supabase.
//   npx playwright test --config playwright.extra-games.config.ts
const PORT = 3200;
const ORIGIN = `http://localhost:${PORT}`;

export default defineConfig({
  testDir: "tests/extra-games",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: "list",
  use: {
    baseURL: ORIGIN,
    trace: "retain-on-failure",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } },
    { name: "phone", use: { ...devices["Pixel 7"], viewport: { width: 390, height: 844 } } },
  ],
  webServer: {
    command: `npx next start -p ${PORT}`,
    url: `${ORIGIN}/dev/extra-games`,
    reuseExistingServer: false,
    timeout: 60_000,
    env: { EXTRA_GAMES_PREVIEW: "on" },
  },
});
