/**
 * content:publish and content:preview against the development Supabase project.
 * Requires: migrations pushed, DEPLOYMENT_STAGE=development, .env.local filled.
 * Uses a temporary copy of the second-couple example under temporary calendar ids.
 */
import { randomBytes } from "node:crypto";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { generatePassword } from "@/lib/password";
import { previewCalendarId, previewContent, PublishError, publishContent } from "../../scripts/lib/publish";
import { storedDays } from "../../scripts/lib/admin";

process.loadEnvFile(".env.local");
if (process.env.DEPLOYMENT_STAGE !== "development") {
  throw new Error("Integration tests only run against a development project (DEPLOYMENT_STAGE=development)");
}
const URL_ = process.env.SUPABASE_URL!;
const PUBLISHABLE = process.env.SUPABASE_PUBLISHABLE_KEY!;
const SECRET = process.env.SUPABASE_SECRET_KEY!;

const admin = createClient(URL_, SECRET, { auth: { persistSession: false, autoRefreshToken: false } });
const anonClient = () =>
  createClient(URL_, PUBLISHABLE, { auth: { persistSession: false, autoRefreshToken: false } });

const run = randomBytes(4).toString("hex");
const CAL = `it-publish-${run}`; // year 2025: every day's unlock time has passed
const PREVIEW_BASE = `it-pv-${run}`; // year 2026, previewed with simulated dates
const createdUsers: string[] = [];
const tmpDirs: string[] = [];

async function adminRpc(fn: string, args: Record<string, unknown>) {
  const { data, error } = await admin.rpc(fn, args);
  if (error) throw new Error(`${fn}: ${error.message}`);
  return data;
}

/** A temporary copy of the second-couple example with its own calendar id and year. */
function contentCopy(calendarId: string, year: number): string {
  const dir = mkdtempSync(path.join(tmpdir(), "advent-publish-"));
  tmpDirs.push(dir);
  cpSync(path.resolve("content/examples/second-couple"), dir, { recursive: true });
  edit(dir, "calendar.yaml", (s) =>
    s.replace(/^calendarId: .*$/m, `calendarId: ${calendarId}`).replace(/^year: .*$/m, `year: ${year}`),
  );
  return dir;
}

function edit(dir: string, rel: string, change: (s: string) => string) {
  const p = path.join(dir, rel);
  writeFileSync(p, change(readFileSync(p, "utf8")));
}

async function recipientDevice(calendarId: string): Promise<SupabaseClient> {
  const email = `it-publish-${run}-${createdUsers.length}@example.com`;
  const password = generatePassword();
  const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (error || !data.user) throw error;
  createdUsers.push(data.user.id);
  await adminRpc("admin_link_recipient", { p_user_id: data.user.id, p_calendar_id: calendarId });
  const client = anonClient();
  const signIn = await client.auth.signInWithPassword({ email, password });
  if (signIn.error) throw signIn.error;
  const started = await client.rpc("app_session_start");
  if (started.error) throw started.error;
  return client;
}

const status = async (c: SupabaseClient) => {
  const { data, error } = await c.rpc("get_calendar_status");
  if (error) throw error;
  return data as { days: { day: number; state: string }[]; nextUnlockAt: string | null };
};
const getDay = async (c: SupabaseClient, day: number) => {
  const { data, error } = await c.rpc("get_day", { p_day: day });
  if (error) throw error;
  return data;
};

let dir: string;
let phone: SupabaseClient;

beforeAll(async () => {
  dir = contentCopy(CAL, 2025);
  await publishContent(admin, dir);
  phone = await recipientDevice(CAL);
});

afterAll(async () => {
  for (const id of createdUsers) await admin.auth.admin.deleteUser(id);
  for (const cal of [CAL, previewCalendarId(PREVIEW_BASE)]) {
    const { data } = await admin.storage.from("calendar-media").list(cal);
    for (const folder of data ?? []) {
      const files = await admin.storage.from("calendar-media").list(`${cal}/${folder.name}`);
      const paths = (files.data ?? []).map((f) => `${cal}/${folder.name}/${f.name}`);
      if (paths.length) await admin.storage.from("calendar-media").remove(paths);
    }
    await adminRpc("admin_delete_calendar", { p_id: cal });
  }
  for (const d of tmpDirs) rmSync(d, { recursive: true, force: true });
});

describe("content:publish", () => {
  it("publishes ready days with their media, and drafts only as empty placeholders", async () => {
    const s = await status(phone);
    expect(s.days.slice(0, 9).every((d) => d.state === "available")).toBe(true);
    expect(s.days.slice(9).every((d) => d.state === "waiting")).toBe(true);

    const day2 = await getDay(phone, 2);
    expect(day2.message).toContain("[Example] This is where a favourite photo would go.");
    const signed = await phone.storage.from("calendar-media").createSignedUrl(`${CAL}/day-02/example-rings.png`, 120);
    expect(signed.error).toBeNull();

    // A published draft is fully locked: only number, unlock time, and state.
    expect(await getDay(phone, 24)).toEqual({ day: 24, unlockAt: expect.any(String), state: "waiting" });
    // (That the draft's text is not stored at all is covered by the unit tests.)
    expect((await storedDays(admin, CAL)).find((d) => d.day_number === 24)).toMatchObject({ status: "draft" });
  });

  it("an unpublished day past its unlock time cannot be opened and is not counted", async () => {
    const res = await phone.rpc("record_progress", { p_day: 10, p_action: "open" });
    expect(res.error).not.toBeNull();
    expect((await status(phone)).days.filter((d) => d.state === "opened")).toHaveLength(0);
  });

  it("republishing keeps progress, updates content, and publishes a newly ready day", async () => {
    expect((await phone.rpc("record_progress", { p_day: 1, p_action: "reveal" })).error).toBeNull();
    expect((await phone.rpc("record_progress", { p_day: 3, p_action: "complete" })).error).toBeNull();

    edit(dir, "days/01.md", (s) => s.replace("Good morning, Mira.", "Good morning again, Mira."));
    edit(dir, "days/10.md", (s) => s.replace("status: draft", "status: ready").concat("[Example] Day ten is finished.\n"));
    const result = await publishContent(admin, dir);
    expect(result.ready).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);

    const s = await status(phone);
    expect(s.days.filter((d) => d.state === "opened").map((d) => d.day)).toEqual([1, 3]);
    expect(s.days[9]?.state).toBe("available");
    const day1 = await getDay(phone, 1);
    expect(day1.message).toContain("Good morning again, Mira.");
    expect(day1.progress).toMatchObject({ revealedAt: expect.any(String) });
    expect((await getDay(phone, 3)).progress.activityStatus).toBe("completed");
  });

  it("repeat publication never deletes media, including files it does not know about", async () => {
    const unrelated = `${CAL}/day-02/kept-by-creator.png`;
    const up = await admin.storage.from("calendar-media").upload(unrelated, Buffer.from("x"), { contentType: "image/png" });
    expect(up.error).toBeNull();
    // Day 2 no longer uses its photo.
    edit(dir, "days/02.md", (s) => s.replace(/media:[\s\S]*?\n---/, "---"));
    await publishContent(admin, dir);
    const files = (await admin.storage.from("calendar-media").list(`${CAL}/day-02`)).data?.map((f) => f.name);
    expect(files).toEqual(expect.arrayContaining(["example-rings.png", "kept-by-creator.png"]));
  });

  it("invalid content publishes nothing", async () => {
    edit(dir, "days/01.md", (s) => s.replace("Good morning again, Mira.", "Changed but not published."));
    edit(dir, "days/05.md", (s) => s.replace("phrase: \"every door leads back to you\"", "phrase: \"too short\""));
    const error = await publishContent(admin, dir).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(PublishError);
    expect((error as PublishError).details).toContainEqual(expect.stringContaining("days/05.md › day 5 › game.phrase"));
    expect((await getDay(phone, 1)).message).toContain("Good morning again, Mira.");
    edit(dir, "days/05.md", (s) => s.replace("phrase: \"too short\"", "phrase: \"every door leads back to you\""));
  });

  it("refuses to unpublish a published day or change its stable id unless asked", async () => {
    edit(dir, "days/04.md", (s) => s.replace("status: ready", "status: draft"));
    const unpublish = await publishContent(admin, dir).catch((e: unknown) => e);
    expect((unpublish as PublishError).details).toContainEqual(expect.stringContaining("--allow-unpublish"));
    expect((await status(phone)).days[3]?.state).toBe("available");

    await publishContent(admin, dir, { allowUnpublish: true });
    expect((await status(phone)).days[3]?.state).toBe("waiting");

    edit(dir, "days/06.md", (s) => s.replace("id: day-06", "id: day-six"));
    const renamed = await publishContent(admin, dir).catch((e: unknown) => e);
    expect((renamed as PublishError).details).toContainEqual(expect.stringContaining("Keep the original id"));
  });

  it("refuses synthetic content in production and reserved preview ids", async () => {
    await expect(publishContent(admin, contentCopy(`${CAL}-x`, 2025), { stage: "production", dryRun: true })).rejects.toThrow(
      /synthetic/,
    );
    await expect(publishContent(admin, contentCopy(`${CAL}-preview`, 2025), { dryRun: true })).rejects.toThrow(/reserved/);
  });
});

describe("content:preview", () => {
  it("simulates a date on a separate preview calendar and opens drafts", async () => {
    const source = contentCopy(PREVIEW_BASE, 2026);
    const previewId = previewCalendarId(PREVIEW_BASE);
    const device = await recipientDevice(CAL);
    const userId = createdUsers.at(-1)!;

    // As if it were noon on December 12, 2026 in Toronto.
    const simulatedNow = new Date("2026-12-12T17:00:00Z");
    await previewContent(admin, source, { simulatedNow, recipientUserId: userId });
    let s = await status(device);
    expect(s.days.filter((d) => d.state === "available").map((d) => d.day)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    expect(s.days[12]?.state).toBe("locked");
    // The countdown runs to the simulated December 13 midnight.
    expect(Date.parse(s.nextUnlockAt!) - Date.now()).toBeGreaterThan(11.5 * 3600_000);
    expect(Date.parse(s.nextUnlockAt!) - Date.now()).toBeLessThan(12.5 * 3600_000);
    // A draft is opened in preview, with its unfinished content.
    expect((await getDay(device, 11)).state).toBe("available");

    // --hide-drafts shows the waiting note for drafts instead.
    await previewContent(admin, source, { simulatedNow, hideDrafts: true, recipientUserId: userId });
    s = await status(device);
    expect(s.days[10]?.state).toBe("waiting");
    expect(s.days[0]?.state).toBe("available");

    // The real calendar is untouched by the preview.
    expect((await storedDays(admin, CAL)).length).toBe(24);
    expect(previewId.endsWith("-preview")).toBe(true);
  });

  it("the date shift refuses any calendar that is not a preview", async () => {
    const { error } = await admin.rpc("admin_preview_shift", { p_calendar_id: CAL, p_simulated_now: "2026-12-24T12:00:00Z" });
    expect(error?.message).toMatch(/not_a_preview_calendar/);
  });

  it("recipients cannot call the creator functions", async () => {
    for (const [fn, args] of [
      ["admin_preview_shift", { p_calendar_id: previewCalendarId(PREVIEW_BASE), p_simulated_now: "2026-12-24T12:00:00Z" }],
      ["admin_day_statuses", { p_calendar_id: CAL }],
    ] as const) {
      expect((await phone.rpc(fn, args)).error).not.toBeNull();
      expect((await anonClient().rpc(fn, args)).error).not.toBeNull();
    }
  });
});
