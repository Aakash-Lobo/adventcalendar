/**
 * Validate a content folder.
 *   npm run content:validate                              (content/private)
 *   npm run content:validate -- --dir content/fixtures
 * Errors (exit code 1) block publishing; warnings (unfinished drafts, drafts
 * unlocking within 48 hours) do not.
 */
import path from "node:path";
import { formatIssue, validateContentDir } from "../src/lib/content/load";

const args = process.argv.slice(2);
const dirFlag = args.indexOf("--dir");
const dir = path.resolve(dirFlag >= 0 && args[dirFlag + 1] ? args[dirFlag + 1]! : "content/private");
const shown = path.relative(process.cwd(), dir) || ".";

const result = validateContentDir(dir);
for (const w of result.warnings) console.warn(`  ! ${formatIssue(w)}`);
if (result.ok) {
  const days = result.content.days;
  const ready = days.filter((d) => d.status === "ready").length;
  const games = days.filter((d) => d.game).length;
  const notes = result.warnings.length ? `, ${result.warnings.length} warning(s)` : "";
  console.log(`✓ ${shown}: valid — ${days.length} days (${ready} ready, ${days.length - ready} draft), ${games} with games${notes}`);
} else {
  console.error(`✗ ${shown}: ${result.issues.length} problem(s)`);
  for (const issue of result.issues) console.error(`  - ${formatIssue(issue)}`);
  process.exitCode = 1;
}
