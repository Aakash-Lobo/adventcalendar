/**
 * Validate a content folder.
 *   npm run content:validate                              (content/private)
 *   npm run content:validate -- --dir content/fixtures
 */
import path from "node:path";
import { formatIssue, validateContentDir } from "../src/lib/content/load";

const args = process.argv.slice(2);
const dirFlag = args.indexOf("--dir");
const dir = path.resolve(dirFlag >= 0 && args[dirFlag + 1] ? args[dirFlag + 1]! : "content/private");

const result = validateContentDir(dir);
if (result.ok) {
  const days = result.content.days;
  const ready = days.filter((d) => d.status === "ready").length;
  const games = days.filter((d) => d.game).length;
  console.log(`✓ ${path.relative(process.cwd(), dir) || "."}: valid — ${days.length} days (${ready} ready, ${days.length - ready} draft), ${games} with games`);
} else {
  console.error(`✗ ${path.relative(process.cwd(), dir) || "."}: ${result.issues.length} problem(s)`);
  for (const issue of result.issues) console.error(`  - ${formatIssue(issue)}`);
  process.exitCode = 1;
}
