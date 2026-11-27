/**
 * Access-control tests against the development Supabase project.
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
const BEFORE_CAL = `it-before-${run}`; // year 2026: every day is still in the future (server time ~ late Nov 2026)
const AFTER_CAL = `it-after-${run}`; // year 2025: every day has unlocked
const createdUsers: string[] = [];

async function adminRpc(fn: string, args: Record<string, unknown>) {
  const { data, error } = await admin.rpc(fn, args);
  if (error) throw new Error(`${fn}: ${error.message}`);
  return data;
}

async function makeCalendar(id: string, year: number) {
  await adminRpc("admin_upsert_calendar", {
    p_id: id,
    p_year: year,
    p_timezone: "Europe/Budapest",
    p_settings: { title: `[Test] ${id}` },
  });
  const days: [number, "ready" | "draft"][] = [
    [1, "ready"],
    [2, "draft"],
    [3, "ready"],
  ];
  for (const [n, status] of days) {
    await adminRpc("admin_upsert_day", {
      p_calendar_id: id,
      p_id: `day-0${n}`,
      p_day: n,
      p_status: status,
      p_title: null,
      p_message: `[Test] secret message ${n}`,
      p_media: n === 1 ? { photo: { file: "p.png", alt: "test" } } : null,
      p_game: null,
    });
  }
  // A media object for an available day (1) and for an unpublished day (2).
  for (const dayId of ["day-01", "day-02"]) {
    const { error } = await admin.storage
      .from("calendar-media")
      .upload(`${id}/${dayId}/p.png`, Buffer.from("not really a png"), { upsert: true, contentType: "image/png" });
    if (error) throw error;
  }
}

/** Create a user linked to a calendar and return a signed-in client with an application session. */
async function signedInRecipient(calendarId: string, startSession = true) {
  const email = `it-${run}-${createdUsers.length}@example.com`;
  const password = generatePassword();
  const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (error || !data.user) throw error;
  createdUsers.push(data.user.id);
  await adminRpc("admin_link_recipient", { p_user_id: data.user.id, p_calendar_id: calendarId });
  const client = anonClient();
  const signIn = await client.auth.signInWithPassword({ email, password });
  if (signIn.error) throw signIn.error;
  if (startSession) {
    const started = await client.rpc("app_session_start");
    if (started.error) throw started.error;
  }
  return { client, userId: data.user.id, email, password };
}

beforeAll(async () => {
  await makeCalendar(BEFORE_CAL, 2026);
  await makeCalendar(AFTER_CAL, 2025);
});

afterAll(async () => {
  for (const id of createdUsers) await admin.auth.admin.deleteUser(id);
  for (const cal of [BEFORE_CAL, AFTER_CAL]) {
    await admin.storage.from("calendar-media").remove([`${cal}/day-01/p.png`, `${cal}/day-02/p.png`]);
    await adminRpc("admin_delete_calendar", { p_id: cal });
  }
});

describe("anonymous access is denied", () => {
  it("cannot call recipient functions", async () => {
    const anon = anonClient();
    for (const [fn, args] of [
      ["get_calendar_status", {}],
      ["get_day", { p_day: 1 }],
      ["app_session_start", {}],
    ] as const) {
      const { data, error } = await anon.rpc(fn, args);
      expect(error, fn).not.toBeNull();
      expect(data).toBeNull();
    }
  });

  it("cannot call admin functions", async () => {
    const { error } = await anonClient().rpc("admin_upsert_calendar", {
      p_id: "it-hack",
      p_year: 2026,
      p_timezone: "UTC",
      p_settings: {},
    });
    expect(error).not.toBeNull();
  });

  it("cannot reach private tables through the Data API", async () => {
    const anon = anonClient();
    expect((await anon.from("days").select("*")).error).not.toBeNull();
    expect((await anon.schema("private").from("days").select("*")).error).not.toBeNull();
  });

  it("cannot read private media", async () => {
    const { data, error } = await anonClient().storage.from("calendar-media").createSignedUrl(`${AFTER_CAL}/day-01/p.png`, 60);
    expect(error).not.toBeNull();
    expect(data).toBeNull();
  });

  it("public registration is disabled", async () => {
    const { data, error } = await anonClient().auth.signUp({
      email: `it-${run}-signup@example.com`,
      password: generatePassword(),
    });
    expect(error).not.toBeNull();
    expect(data.user).toBeNull();
  });
});

describe("authenticated access without a valid application session", () => {
  it("is denied before app_session_start", async () => {
    const { client } = await signedInRecipient(AFTER_CAL, false);
    expect((await client.rpc("get_calendar_status")).error?.code).toBe("28000");
  });

  it("cannot read tables or other functions directly", async () => {
    const { client } = await signedInRecipient(AFTER_CAL);
    expect((await client.schema("private").from("days").select("*")).error).not.toBeNull();
    expect((await client.rpc("admin_link_recipient", { p_user_id: crypto.randomUUID(), p_calendar_id: AFTER_CAL })).error).not.toBeNull();
  });

  it("is denied after the session is revoked (this device)", async () => {
    const { client } = await signedInRecipient(AFTER_CAL);
    expect((await client.rpc("get_calendar_status")).error).toBeNull();
    await client.rpc("app_session_end", { p_everywhere: false });
    expect((await client.rpc("get_calendar_status")).error?.code).toBe("28000");
  });

  it("is denied on every device after sign out everywhere", async () => {
    const { client, email, password } = await signedInRecipient(AFTER_CAL);
    // Second device: an independent sign-in as the same user.
    const second = anonClient();
    await second.auth.signInWithPassword({ email, password });
    await second.rpc("app_session_start");
    expect((await second.rpc("get_calendar_status")).error).toBeNull();

    await client.rpc("app_session_end", { p_everywhere: true });
    expect((await client.rpc("get_calendar_status")).error?.code).toBe("28000");
    expect((await second.rpc("get_calendar_status")).error?.code).toBe("28000");
  });

  it("is denied after the seven-day session expires, and restarting cannot extend it", async () => {
    const { client, userId } = await signedInRecipient(AFTER_CAL);
    const first = await client.rpc("app_session_start");
    const again = await client.rpc("app_session_start");
    expect(again.data).toBe(first.data);
    const expires = new Date(first.data as string).getTime();
    expect(expires - Date.now()).toBeGreaterThan(6.9 * 24 * 3600 * 1000);
    expect(expires - Date.now()).toBeLessThanOrEqual(7 * 24 * 3600 * 1000);

    await adminRpc("admin_expire_sessions", { p_user_id: userId });
    expect((await client.rpc("get_calendar_status")).error?.code).toBe("28000");
    // Refreshing the token keeps the same provider session: still expired.
    await client.auth.refreshSession();
    await client.rpc("app_session_start");
    expect((await client.rpc("get_calendar_status")).error?.code).toBe("28000");
  });
});

describe("before the season (future days)", () => {
  let client: SupabaseClient;
  beforeAll(async () => {
    ({ client } = await signedInRecipient(BEFORE_CAL));
  });

  it("status lists only numbers, unlock times, and locked states", async () => {
    const { data, error } = await client.rpc("get_calendar_status");
    expect(error).toBeNull();
    expect(data.days.map((d: { state: string }) => d.state)).toEqual(["locked", "locked", "locked"]);
    expect(data.nextUnlockAt).toBe("2026-11-30T23:00:00+00:00");
    expect(JSON.stringify(data)).not.toContain("secret message");
  });

  it("a future day returns no content", async () => {
    const { data } = await client.rpc("get_day", { p_day: 1 });
    expect(data).toEqual({ day: 1, unlockAt: "2026-11-30T23:00:00+00:00", state: "locked" });
  });

  it("future-day media cannot be signed", async () => {
    const { error } = await client.storage.from("calendar-media").createSignedUrl(`${BEFORE_CAL}/day-01/p.png`, 60);
    expect(error).not.toBeNull();
  });
});

describe("after the season (past days)", () => {
  let client: SupabaseClient;
  beforeAll(async () => {
    ({ client } = await signedInRecipient(AFTER_CAL));
  });

  it("past published days are available; unpublished days wait", async () => {
    const { data } = await client.rpc("get_calendar_status");
    expect(data.days.map((d: { state: string }) => d.state)).toEqual(["available", "waiting", "available"]);
    expect(data.nextUnlockAt).toBeNull();
  });

  it("an available day returns its content", async () => {
    const { data } = await client.rpc("get_day", { p_day: 1 });
    expect(data).toMatchObject({ day: 1, id: "day-01", state: "available", message: "[Test] secret message 1" });
  });

  it("an unpublished day stays fully locked even after its unlock time", async () => {
    const { data } = await client.rpc("get_day", { p_day: 2 });
    expect(data).toEqual({ day: 2, unlockAt: "2025-12-01T23:00:00+00:00", state: "waiting" });
  });

  it("media: available day signs, unpublished day and other calendars do not", async () => {
    const bucket = client.storage.from("calendar-media");
    expect((await bucket.createSignedUrl(`${AFTER_CAL}/day-01/p.png`, 120)).error).toBeNull();
    expect((await bucket.createSignedUrl(`${AFTER_CAL}/day-02/p.png`, 120)).error).not.toBeNull();
    expect((await bucket.createSignedUrl(`${BEFORE_CAL}/day-01/p.png`, 120)).error).not.toBeNull();
  });

  it("cannot read another calendar's days", async () => {
    const { data } = await client.rpc("get_calendar_status");
    expect(data.calendar.id).toBe(AFTER_CAL);
  });
});

describe("unlock time derivation and boundaries (database logic)", () => {
  it.each([
    [2026, 1, "Europe/Budapest", "2026-11-30T23:00:00+00:00"],
    [2026, 24, "Europe/Budapest", "2026-12-23T23:00:00+00:00"],
    [2026, 1, "America/New_York", "2026-12-01T05:00:00+00:00"],
    [2026, 1, "Pacific/Auckland", "2026-11-30T11:00:00+00:00"],
    [2026, 1, "UTC", "2026-12-01T00:00:00+00:00"],
  ])("year %i day %i in %s unlocks at %s", async (year, day, tz, expected) => {
    expect(await adminRpc("admin_compute_unlock_at", { p_year: year, p_day: day, p_timezone: tz })).toBe(expected);
  });

  it("is locked one millisecond before midnight and available at midnight", async () => {
    const unlock = "2026-11-30T23:00:00.000Z";
    const state = (now: string, status = "ready") =>
      adminRpc("admin_day_state", { p_unlock_at: unlock, p_status: status, p_now: now });
    expect(await state("2026-11-30T22:59:59.999Z")).toBe("locked");
    expect(await state("2026-11-30T23:00:00.000Z")).toBe("available");
    expect(await state("2026-12-24T12:00:00.000Z")).toBe("available");
    expect(await state("2026-11-30T23:00:00.000Z", "draft")).toBe("waiting");
    expect(await state("2026-11-30T22:59:59.999Z", "draft")).toBe("locked");
  });

  it("rejects an unknown timezone", async () => {
    const { error } = await admin.rpc("admin_upsert_calendar", {
      p_id: `it-badtz-${run}`,
      p_year: 2026,
      p_timezone: "Europe/Atlantis",
      p_settings: {},
    });
    expect(error).not.toBeNull();
  });
});

describe("login throttling", () => {
  it("allows five attempts per 15 minutes per client, then blocks", async () => {
    const anon = anonClient();
    const key = randomBytes(32).toString("hex");
    const ids: string[] = [];
    for (let i = 0; i < 5; i++) {
      const { data, error } = await anon.rpc("login_attempt_begin", { p_client_key: key });
      expect(error).toBeNull();
      expect(data).toBeTruthy();
      ids.push(data);
    }
    expect((await anon.rpc("login_attempt_begin", { p_client_key: key })).data).toBeNull();
    // Another client is unaffected.
    expect((await anon.rpc("login_attempt_begin", { p_client_key: randomBytes(32).toString("hex") })).data).toBeTruthy();
    // A successful login clears its own attempt.
    await anon.rpc("login_attempt_succeeded", { p_attempt_id: ids[0] });
    expect((await anon.rpc("login_attempt_begin", { p_client_key: key })).data).toBeTruthy();
  });

  it("rejects malformed client keys", async () => {
    expect((await anonClient().rpc("login_attempt_begin", { p_client_key: "1.2.3.4" })).error).not.toBeNull();
  });
});
