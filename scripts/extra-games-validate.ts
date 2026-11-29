/**
 * Validate a folder of extra-game configs (one .yaml per game, media in media/).
 *   npx tsx scripts/extra-games-validate.ts                                   (content/private/extra-games)
 *   npx tsx scripts/extra-games-validate.ts --dir content/extra-games/fixtures
 */
import path from "node:path";
import { formatIssue } from "../src/lib/content/load";
import { validateExtraGamesDir } from "../src/lib/content/extra-games-load";

const args = process.argv.slice(2);
const dirFlag = args.indexOf("--dir");
const dir = path.resolve(dirFlag >= 0 && args[dirFlag + 1] ? args[dirFlag + 1]! : "content/private/extra-games");
const shown = path.relative(process.cwd(), dir) || ".";

const result = validateExtraGamesDir(dir);
if (result.ok) {
  const kinds = result.games.map((g) => g.config.type).join(", ");
  console.log(`✓ ${shown}: valid — ${result.games.length} game(s): ${kinds}`);
} else {
  console.error(`✗ ${shown}: ${result.issues.length} problem(s)`);
  for (const issue of result.issues) console.error(`  - ${formatIssue(issue)}`);
  process.exitCode = 1;
}
