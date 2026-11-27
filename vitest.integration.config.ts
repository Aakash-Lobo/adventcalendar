import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Integration tests run against the DEVELOPMENT Supabase project in .env.local.
// They create temporary users/calendars and remove them afterwards.
export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    environment: "node",
    include: ["tests/integration/**/*.test.ts"],
    testTimeout: 30_000,
    hookTimeout: 60_000,
    fileParallelism: false,
  },
});
