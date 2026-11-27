/**
 * Progress and introduction-state tests against the development Supabase project.
 * Requires: migrations pushed, DEPLOYMENT_STAGE=development, .env.local filled.
 */
import { randomBytes } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { generatePassword } from "@/lib/password";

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
const CAL = `it-progress-${run}`; // year 2025: every ready day has unlocked
const FUTURE_CAL = `it-progress-future-${run}`; // year 2026: every day is still locked
const createdUsers: string[] = [];

async function adminRpc(fn: string, args: Record<string, unknown>) {
  const { data, error } = await admin.rpc(fn, args);
  if (error) throw new Error(`${fn}: ${error.message}`);
  return data;
}

async function makeCalendar(id: string, year: number) {
  await adminRpc("admin_upsert_calendar", { p_id: id, p_year: year, p_timezone: "Europe/Budapest", p_settings: {} });
  for (const [n, status] of [
    [1, "ready"],
    [2, "draft"],
    [3, "ready"],
    [4, "ready"],
  ] as const) {
    await adminRpc("admin_upsert_day", {
      p_calendar_id: id,
      p_id: `day-0${n}`,
      p_day: n,
      p_status: status,
      p_title: null,
      p_message: `[Test] message ${n}`,
      p_media: null,
      p_game: n === 3 ? { type: "tree" } : null,
    });
  }
}

/** A new recipient on `calendarId`, plus a function that signs in another device. */
async function recipient(calendarId: string) {
  const email = `it-${run}-${createdUsers.length}@example.com`;
  const password = generatePassword();
  const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (error || !data.user) throw error;
  createdUsers.push(data.user.id);
  await adminRpc("admin_link_recipient", { p_user_id: data.user.id, p_calendar_id: calendarId });
  const device = async () => {
    const client = anonClient();
    const signIn = await client.auth.signInWithPassword({ email, password });
    if (signIn.error) throw signIn.error;
    const started = await client.rpc("app_session_start");
    if (started.error) throw started.error;
    return client;
  };
  return { userId: data.user.id, device };
}

const status = async (c: SupabaseClient) => {
  const { data, error } = await c.rpc("get_calendar_status");
  if (error) throw error;
  return data;
};
const record = (c: SupabaseClient, day: number, action: string, output?: unknown) =>
  c.rpc("record_progress", { p_day: day, p_action: action, ...(output !== undefined ? { p_output: output } : {}) });

beforeAll(async () => {
  await makeCalendar(CAL, 2025);
  await makeCalendar(FUTURE_CAL, 2026);
});

afterAll(async () => {
  for (const id of createdUsers) await admin.auth.admin.deleteUser(id);
  for (const cal of [CAL, FUTURE_CAL]) await adminRpc("admin_delete_calendar", { p_id: cal });
});

describe("record_progress", () => {
  it("opens and reveals a day; the second device sees it", async () => {
    const { device } = await recipient(CAL);
    const phone = await device();
    const laptop = await device();

    const opened = await record(phone, 1, "open");
    expect(opened.error).toBeNull();
    expect(opened.data).toMatchObject({ day: 1, revealedAt: null, activityStatus: "none" });
    expect(opened.data.openedAt).toBeTruthy();

    const before = await status(laptop);
    expect(before.days[0]).toMatchObject({ day: 1, state: "opened", revealed: false });

    expect((await record(laptop, 1, "reveal")).error).toBeNull();
    const after = await status(phone);
    expect(after.days[0]).toMatchObject({ state: "opened", revealed: true });
    expect(after.days.filter((d: { state: string }) => d.state === "opened")).toHaveLength(1);

    const day = await phone.rpc("get_day", { p_day: 1 });
    expect(day.data.progress).toMatchObject({ activityStatus: "none" });
    expect(day.data.progress.revealedAt).toBeTruthy();
  });

  it("is idempotent: repeats keep the first timestamps", async () => {
    const { device } = await recipient(CAL);
    const c = await device();
    const first = (await record(c, 1, "reveal")).data;
    expect(first.openedAt).toBeTruthy();
    expect(first.revealedAt).toBeTruthy();
    for (const action of ["open", "reveal", "open"]) {
      const again = (await record(c, 1, action)).data;
      expect(again.openedAt).toBe(first.openedAt);
      expect(again.revealedAt).toBe(first.revealedAt);
    }
  });

  it("concurrent requests from two devices count one opened day", async () => {
    const { device } = await recipient(CAL);
    const [a, b] = [await device(), await device()];
    const results = await Promise.all(
      Array.from({ length: 12 }, (_, i) => record(i % 2 ? a : b, 4, ["open", "reveal", "skip"][i % 3]!)),
    );
    for (const r of results) expect(r.error).toBeNull();
    const s = await status(a);
    expect(s.days.filter((d: { state: string }) => d.state === "opened").map((d: { day: number }) => d.day)).toEqual([4]);
    expect(new Set(results.map((r) => r.data.openedAt)).size).toBe(1);
  });

  it("a stale skip never downgrades a completion", async () => {
    const { device } = await recipient(CAL);
    const [fresh, stale] = [await device(), await device()];
    const tree = { ornaments: Array.from({ length: 5 }, (_, i) => ({ x: i / 5, y: 0.5 })) };
    expect((await record(fresh, 3, "complete", tree)).data.activityStatus).toBe("completed");
    expect((await record(stale, 3, "skip")).data.activityStatus).toBe("completed");
    expect((await record(stale, 3, "open")).data.activityStatus).toBe("completed");
    expect((await record(fresh, 3, "complete")).data.activityStatus).toBe("completed");
    // The saved decoration comes back with the day, on any device, and a later
    // completion without output keeps it.
    const day = await stale.rpc("get_day", { p_day: 3 });
    expect(day.data.progress).toMatchObject({ activityStatus: "completed", activityOutput: tree });
  });

  it("skip upgrades none; complete upgrades skip", async () => {
    const { device } = await recipient(CAL);
    const c = await device();
    expect((await record(c, 3, "skip")).data.activityStatus).toBe("skipped");
    expect((await record(c, 3, "complete")).data.activityStatus).toBe("completed");
  });

  it("rejects future, unpublished, and unknown days without writing", async () => {
    const { device: futureDevice } = await recipient(FUTURE_CAL);
    const future = await futureDevice();
    const locked = await record(future, 1, "open");
    expect(locked.error?.code).toBe("AC403");
    expect((await status(future)).days[0].state).toBe("locked");

    const { device } = await recipient(CAL);
    const c = await device();
    expect((await record(c, 2, "open")).error?.code).toBe("AC403");
    expect((await status(c)).days[1]).toMatchObject({ state: "waiting", revealed: false });
    expect((await record(c, 9, "open")).error?.code).toBe("P0002");
  });

  it("rejects invalid actions and output on the wrong action or oversized output", async () => {
    const { device } = await recipient(CAL);
    const c = await device();
    expect((await record(c, 1, "unlock")).error?.code).toBe("22023");
    expect((await record(c, 1, "skip", { a: 1 })).error?.code).toBe("22023");
    expect((await record(c, 1, "complete", { big: "x".repeat(9000) })).error?.code).toBe("22023");
  });

  it("is denied without a valid session or anonymously", async () => {
    expect((await record(anonClient(), 1, "open")).error).not.toBeNull();
    const { device } = await recipient(CAL);
    const c = await device();
    await c.rpc("app_session_end", { p_everywhere: false });
    expect((await record(c, 1, "open")).error?.code).toBe("28000");
  });
});

describe("introduction state", () => {
  it("first login is pending with no first opening; finishing ends it for this session only", async () => {
    const { device } = await recipient(CAL);
    const first = await device();
    let s = await status(first);
    expect(s).toMatchObject({ introPending: true, firstOpeningDoneAt: null });

    const done = await first.rpc("finish_intro");
    expect(done.error).toBeNull();
    expect(done.data.firstOpeningDoneAt).toBeTruthy();
    s = await status(first);
    expect(s).toMatchObject({ introPending: false, firstOpeningDoneAt: done.data.firstOpeningDoneAt });

    // Finishing again changes nothing.
    expect((await first.rpc("finish_intro")).data.firstOpeningDoneAt).toBe(done.data.firstOpeningDoneAt);

    // A new login (another device) gets the returning introduction once.
    const second = await device();
    s = await status(second);
    expect(s).toMatchObject({ introPending: true, firstOpeningDoneAt: done.data.firstOpeningDoneAt });
    await second.rpc("finish_intro");
    expect((await status(second)).introPending).toBe(false);
  });

  it("relinking the recipient to another calendar resets the first opening", async () => {
    const { userId, device } = await recipient(CAL);
    const c = await device();
    await c.rpc("finish_intro");
    await adminRpc("admin_link_recipient", { p_user_id: userId, p_calendar_id: CAL });
    expect((await status(c)).firstOpeningDoneAt).toBeTruthy();
    await adminRpc("admin_link_recipient", { p_user_id: userId, p_calendar_id: FUTURE_CAL });
    expect((await status(c)).firstOpeningDoneAt).toBeNull();
  });
});

describe("admin_delay_day_unlock", () => {
  it("can delay a day but never unlock one early", async () => {
    const soon = new Date(Date.now() + 60_000).toISOString();
    await adminRpc("admin_delay_day_unlock", { p_calendar_id: CAL, p_day: 4, p_unlock_at: soon });
    const { device } = await recipient(CAL);
    const c = await device();
    const s = await status(c);
    expect(s.days[3].state).toBe("locked");
    expect(Date.parse(s.nextUnlockAt)).toBe(Date.parse(soon));
    expect((await record(c, 4, "open")).error?.code).toBe("AC403");

    const early = await admin.rpc("admin_delay_day_unlock", {
      p_calendar_id: FUTURE_CAL,
      p_day: 1,
      p_unlock_at: "2026-11-01T00:00:00Z",
    });
    expect(early.error).not.toBeNull();
    expect(
      (await admin.rpc("admin_delay_day_unlock", { p_calendar_id: CAL, p_day: 4, p_unlock_at: soon })).error,
    ).toBeNull();
    // The recipient cannot call it.
    expect((await c.rpc("admin_delay_day_unlock", { p_calendar_id: CAL, p_day: 4, p_unlock_at: soon })).error).not.toBeNull();
  });
});
