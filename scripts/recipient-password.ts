/**
 * Provision the recipient account, or recover it by setting a new password.
 * Generates a unique 24-character password, links the account to a calendar,
 * and revokes every existing application session.
 *
 *   npm run admin:recipient-password -- --calendar <calendarId>
 *       Prints the new password ONCE to this terminal. Deliver it privately;
 *       never commit it, paste it into chat, or store it in notes.
 *
 *   npm run admin:recipient-password -- --calendar <calendarId> --save-test-password
 *       Development only: writes TEST_RECIPIENT_PASSWORD to .env.local
 *       (gitignored) for automated tests instead of printing it.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { generatePassword } from "../src/lib/password";
import { adminClient, findUserByEmail, loadLocalEnv, requireDevelopmentStage, requireEnv } from "./lib/admin";

loadLocalEnv();
const args = process.argv.slice(2);
const calendarFlag = args.indexOf("--calendar");
const calendarId = calendarFlag >= 0 ? args[calendarFlag + 1] : undefined;
const saveTestPassword = args.includes("--save-test-password");
if (!calendarId) throw new Error("Pass --calendar <calendarId>");
if (saveTestPassword) requireDevelopmentStage("--save-test-password");

const email = requireEnv("RECIPIENT_ACCOUNT_EMAIL");
const admin = adminClient();
const password = generatePassword();

const existing = await findUserByEmail(admin, email);
let userId: string;
if (existing) {
  const { error } = await admin.auth.admin.updateUserById(existing.id, { password });
  if (error) throw error;
  userId = existing.id;
} else {
  const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (error || !data.user) throw error ?? new Error("User creation failed");
  userId = data.user.id;
}

for (const [fn, fnArgs] of [
  ["admin_link_recipient", { p_user_id: userId, p_calendar_id: calendarId }],
  ["admin_revoke_sessions", { p_user_id: userId }],
] as const) {
  const { error } = await admin.rpc(fn, fnArgs);
  if (error) throw new Error(`${fn} failed: ${error.message}`);
}

console.log(`✓ ${existing ? "Password reset" : "Recipient created"}; linked to ${calendarId}; all sessions revoked.`);
if (saveTestPassword) {
  const envPath = ".env.local";
  const current = existsSync(envPath) ? readFileSync(envPath, "utf8") : "";
  const line = `TEST_RECIPIENT_PASSWORD=${password}`;
  const next = /^TEST_RECIPIENT_PASSWORD=.*$/m.test(current)
    ? current.replace(/^TEST_RECIPIENT_PASSWORD=.*$/m, line)
    : `${current.replace(/\n?$/, "\n")}${line}\n`;
  writeFileSync(envPath, next);
  console.log("✓ Saved TEST_RECIPIENT_PASSWORD to .env.local (development only).");
} else {
  console.log("\nNew password (shown once — store it privately):\n");
  console.log(`  ${password}\n`);
}
