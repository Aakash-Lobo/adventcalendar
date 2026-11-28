/**
 * Preview content on the DEVELOPMENT database with a simulated date.
 *   npm run content:preview                          (content/private, today)
 *   npm run content:preview -- --day 8               (as if it were noon on December 8)
 *   npm run content:preview -- --date 2026-12-08T23:59
 *   npm run content:preview -- --day 25              (every day unlocked)
 *   npm run content:preview -- --hide-drafts         (drafts show the waiting note)
 *   npm run content:preview -- --keep-progress       (keep the preview's opened days)
 *   npm run content:preview -- --dir content/fixtures
 *
 * Loads the folder into a separate "<calendarId>-preview" calendar and links the
 * development recipient to it. Refuses to run unless DEPLOYMENT_STAGE=development.
 * The real calendar and its progress are never touched.
 */
import path from "node:path";
import { formatIssue, validateContentDir } from "../src/lib/content/load";
import { adminClient, findUserByEmail, loadLocalEnv, requireDevelopmentStage, requireEnv } from "./lib/admin";
import { parseSimulatedNow, PublishError, previewContent } from "./lib/publish";

const args = process.argv.slice(2);
const value = (name: string) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};
const dir = path.resolve(value("--dir") ?? "content/private");
const shown = path.relative(process.cwd(), dir) || ".";

loadLocalEnv();
requireDevelopmentStage("Previewing content");

try {
  const check = validateContentDir(dir);
  if (!check.ok) throw new PublishError(`${check.issues.length} problem(s) found`, check.issues.map(formatIssue));
  const { year, timezone } = check.content.settings;
  const simulatedNow = parseSimulatedNow({ day: value("--day"), date: value("--date") }, year, timezone);

  const admin = adminClient();
  const user = await findUserByEmail(admin, requireEnv("RECIPIENT_ACCOUNT_EMAIL"));
  if (!user) throw new PublishError("The development recipient account does not exist yet: run npm run admin:recipient-password first");

  const result = await previewContent(admin, dir, {
    simulatedNow,
    hideDrafts: args.includes("--hide-drafts"),
    keepProgress: args.includes("--keep-progress"),
    recipientUserId: user.id,
  });
  for (const w of result.warnings) console.warn(`  ! ${formatIssue(w)}`);
  for (const m of result.media.skippedMissing) console.warn(`  ! Missing media left out: ${m}`);
  const when = new Intl.DateTimeFormat("en-GB", { timeZone: timezone, dateStyle: "full", timeStyle: "short" }).format(result.simulatedNow);
  console.log(`✓ Preview ready: ${shown} → ${result.calendarId}, behaving as if it were ${when} (${timezone})`);
  console.log("  Run npm run dev, open http://localhost:3000, and sign in with the development test password.");
  console.log("  When finished, npm run db:seed:fixtures links the recipient back to the fixture calendar.");
} catch (err) {
  if (err instanceof PublishError) {
    console.error(`✗ ${shown}: ${err.message}`);
    for (const line of err.details) console.error(`  - ${line}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
