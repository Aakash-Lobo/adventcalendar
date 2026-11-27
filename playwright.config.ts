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
      testIgnore: "daily-flow.spec.ts",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } },
    },
    {
      name: "phone",
      testIgnore: "daily-flow.spec.ts",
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
  ],
  webServer: {
    command: `npx next start -p ${PORT}`,
    url: ORIGIN,
    reuseExistingServer: false,
    timeout: 60_000,
    env: { APP_ORIGIN: ORIGIN },
  },
});
