import { defineConfig, devices } from "@playwright/test";

// Browser tests run against the production build (`npm run build` first),
// so they also prove development-only routes are unavailable in production.
// Auth tests use the development Supabase project and TEST_RECIPIENT_PASSWORD
// from .env.local.
try {
  process.loadEnvFile(".env.local");
} catch {
  // No local env: auth tests will be skipped.
}

const PORT = 3100;
const ORIGIN = `http://localhost:${PORT}`;

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: "list",
  use: {
    baseURL: ORIGIN,
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "desktop",
      testIgnore: ["daily-flow.spec.ts", "scene.spec.ts", "games.spec.ts", "customization.spec.ts"],
      use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } },
    },
    {
      name: "phone",
      testIgnore: ["daily-flow.spec.ts", "scene.spec.ts", "games.spec.ts", "customization.spec.ts"],
      use: { ...devices["Pixel 7"], viewport: { width: 390, height: 844 } },
    },
    // The daily flow relinks the shared recipient to a temporary calendar, so it
    // runs alone, after the other projects (auth tests sign out every session).
    {
      name: "flow",
      testMatch: "daily-flow.spec.ts",
      dependencies: ["desktop", "phone"],
      use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } },
    },
    // Phase 4 scene checks also relink the recipient, so they run after the flow.
    {
      name: "scene",
      testMatch: "scene.spec.ts",
      dependencies: ["flow"],
      use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } },
    },
    // Phase 5 games relink the recipient too, so they run after the scene.
    {
      name: "games",
      testMatch: "games.spec.ts",
      dependencies: ["scene"],
      use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } },
    },
    // Phase 6 customization previews a second couple's calendar; it runs last.
    {
      name: "customization",
      testMatch: "customization.spec.ts",
      dependencies: ["games"],
      use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } },
    },
  ],
  webServer: {
    command: `npx next start -p ${PORT}`,
    url: ORIGIN,
    reuseExistingServer: false,
    timeout: 60_000,
    // THEME_PREVIEW lets the scene tests compare the four colourways.
    env: { APP_ORIGIN: ORIGIN, THEME_PREVIEW: "on" },
  },
});
