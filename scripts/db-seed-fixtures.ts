/**
 * Seed the synthetic fixture calendar into a DEVELOPMENT Supabase project and
 * link the recipient account to it (if it exists).
 *   npm run db:seed:fixtures
 * Refuses to run unless DEPLOYMENT_STAGE=development.
 */
import path from "node:path";
import { formatIssue, validateContentDir } from "../src/lib/content/load";
import { adminClient, findUserByEmail, loadLocalEnv, requireDevelopmentStage, upsertContent } from "./lib/admin";

loadLocalEnv();
requireDevelopmentStage("Seeding fixtures");

const dir = path.resolve("content/fixtures");
const result = validateContentDir(dir);
if (!result.ok) {
  for (const issue of result.issues) console.error(`  - ${formatIssue(issue)}`);
  throw new Error("Fixture content is invalid");
}

const admin = adminClient();
await upsertContent(admin, result.content, dir, { drafts: "content" });
console.log(`✓ Seeded ${result.content.settings.calendarId} (${result.content.days.length} days)`);

const email = process.env.RECIPIENT_ACCOUNT_EMAIL;
if (email) {
  const user = await findUserByEmail(admin, email);
  if (user) {
    const { error } = await admin.rpc("admin_link_recipient", {
      p_user_id: user.id,
      p_calendar_id: result.content.settings.calendarId,
    });
    if (error) throw error;
    console.log("✓ Linked the recipient account to the fixture calendar");
  } else {
    console.log("Recipient account not created yet: run npm run admin:recipient-password next.");
  }
}
