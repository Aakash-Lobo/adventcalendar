/**
 * Publish the creator's content to the Supabase project in the environment.
 *   npm run content:publish                       (content/private)
 *   npm run content:publish -- --dir <folder>
 *   npm run content:publish -- --dry-run          (check only, write nothing)
 *   npm run content:publish -- --allow-unpublish  (let a published day go back to draft)
 *
 * Everything is validated first; any error publishes nothing. Ready days are
 * published with their media; draft days only as empty placeholders.
 */
import path from "node:path";
import { formatIssue } from "../src/lib/content/load";
import { adminClient, loadLocalEnv, requireEnv } from "./lib/admin";
import { PublishError, publishContent } from "./lib/publish";

const args = process.argv.slice(2);
const flag = (name: string) => args.includes(name);
const dirIndex = args.indexOf("--dir");
const dir = path.resolve(dirIndex >= 0 && args[dirIndex + 1] ? args[dirIndex + 1]! : "content/private");
const shown = path.relative(process.cwd(), dir) || ".";

loadLocalEnv();
const stage = process.env.DEPLOYMENT_STAGE ?? "(unset)";
const host = new URL(requireEnv("SUPABASE_URL")).host;

try {
  const result = await publishContent(adminClient(), dir, {
    dryRun: flag("--dry-run"),
    allowUnpublish: flag("--allow-unpublish"),
    stage,
  });
  for (const w of result.warnings) console.warn(`  ! ${formatIssue(w)}`);
  const list = (days: number[]) => (days.length ? days.join(", ") : "none");
  console.log(`${result.dryRun ? "Dry run — nothing written. Would publish" : "✓ Published"} ${shown} → ${result.calendarId} on ${host} (${stage})`);
  console.log(`  Ready (visible once unlocked): ${list(result.ready)}`);
  console.log(`  Drafts (held back, shown as "still being wrapped"): ${list(result.drafts)}`);
  if (!result.dryRun) console.log(`  Media uploaded: ${result.media.uploaded.length} file(s); nothing deleted`);
} catch (err) {
  if (err instanceof PublishError) {
    console.error(`✗ ${shown}: ${err.message}`);
    for (const line of err.details) console.error(`  - ${line}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
