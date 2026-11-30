import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";

/** Every file the browser can download from the production build. */
function clientFiles(dir = ".next/static"): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    return statSync(full).isDirectory() ? clientFiles(full) : [full];
  });
}

test("client bundles contain no content or credentials", async ({}, info) => {
  test.skip(info.project.name !== "desktop", "filesystem check runs once");
  const forbidden = [
    "Day 1 sample message",
    "[Test] secret",
    "[E2E] Day",
    "[Example] Good morning",
    "Teo is still wrapping",
    process.env.SUPABASE_SECRET_KEY,
    process.env.SUPABASE_PUBLISHABLE_KEY,
    process.env.TEST_RECIPIENT_PASSWORD,
    process.env.RECIPIENT_ACCOUNT_EMAIL,
  ].filter((s): s is string => Boolean(s));

  // Public files too, if the project ever adds a public/ folder.
  const files = [...clientFiles(), ...(existsSync("public") ? clientFiles("public") : [])];
  expect(files.length).toBeGreaterThan(0);
  for (const file of files) {
    const text = readFileSync(file, "utf8");
    for (const needle of forbidden) {
      expect(text.includes(needle), `${file} contains a forbidden value`).toBe(false);
    }
  }
});
