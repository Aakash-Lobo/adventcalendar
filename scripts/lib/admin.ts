/**
 * Shared helpers for setup/import scripts. These are the ONLY places that use
 * SUPABASE_SECRET_KEY; request-handling code never does.
 */
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { mediaReferences } from "../../src/lib/content/load";
import type { CalendarContent, DayDefinition } from "../../src/lib/contracts/calendar";

export function loadLocalEnv() {
  // A preloaded env file (e.g. the prod:* scripts' --env-file=.env.prod.local) sets
  // DEPLOYMENT_STAGE. Then .env.local is not merged in, so a value missing from that
  // file fails loudly instead of silently falling back to the development project.
  if (process.env.DEPLOYMENT_STAGE) return;
  try {
    process.loadEnvFile(".env.local");
  } catch {
    // No .env.local: rely on the existing environment.
  }
}

export function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable ${name} (see .env.example)`);
  return value;
}

/** Fixture seeding and test passwords are only allowed against a development project. */
export function requireDevelopmentStage(action: string) {
  if (process.env.DEPLOYMENT_STAGE !== "development") {
    throw new Error(`${action} is only allowed when DEPLOYMENT_STAGE=development.`);
  }
}

export function adminClient(): SupabaseClient {
  return createClient(requireEnv("SUPABASE_URL"), requireEnv("SUPABASE_SECRET_KEY"), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function findUserByEmail(admin: SupabaseClient, email: string) {
  for (let page = 1; ; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw error;
    const match = data.users.find((u) => u.email?.toLowerCase() === email.toLowerCase());
    if (match) return match;
    if (data.users.length < 1000) return null;
  }
}

const CONTENT_TYPES: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".mp3": "audio/mpeg",
  ".m4a": "audio/mp4",
  ".ogg": "audio/ogg",
};

function dayMediaFiles(day: DayDefinition): string[] {
  return [...new Set(mediaReferences(day).map((ref) => ref.file))];
}

async function rpc(admin: SupabaseClient, fn: string, args: Record<string, unknown>) {
  const { data, error } = await admin.rpc(fn, args);
  if (error) throw new Error(`${fn} failed: ${error.message}`);
  return data as unknown;
}

export type UpsertOptions = {
  /** Store under this calendar id instead of settings.calendarId (preview calendars). */
  calendarId?: string;
  /**
   * How draft days are stored:
   *   "placeholder" — status draft with no title, message, media, or game, so
   *                   unfinished writing never leaves the creator's computer
   *                   (content:publish).
   *   "content"     — status draft with its content (fixtures).
   *   "ready"       — shown as ready, with its content (draft preview only).
   */
  drafts: "placeholder" | "content" | "ready";
};

export type UpsertReport = { uploaded: string[]; skippedMissing: string[] };

/**
 * Upsert the calendar, its days (by stable id, never touching progress), and
 * each stored day's referenced media into the private bucket at
 * <calendar>/<day-id>/<file>. Media is only ever added or replaced, never
 * deleted, so repeat publication cannot remove unrelated files.
 */
export async function upsertContent(
  admin: SupabaseClient,
  content: CalendarContent,
  contentDir: string,
  options: UpsertOptions,
): Promise<UpsertReport> {
  const { settings, days } = content;
  const calendarId = options.calendarId ?? settings.calendarId;
  const report: UpsertReport = { uploaded: [], skippedMissing: [] };
  await rpc(admin, "admin_upsert_calendar", {
    p_id: calendarId,
    p_year: settings.year,
    p_timezone: settings.timezone,
    p_settings: {
      title: settings.title,
      names: settings.names,
      language: settings.language,
      appearance: settings.appearance,
      text: settings.text,
    },
  });
  for (const day of days) {
    const placeholder = day.status === "draft" && options.drafts === "placeholder";
    await rpc(admin, "admin_upsert_day", {
      p_calendar_id: calendarId,
      p_id: day.id,
      p_day: day.day,
      p_status: day.status === "draft" && options.drafts === "ready" ? "ready" : day.status,
      p_title: placeholder ? null : (day.title ?? null),
      p_message: placeholder ? "" : day.message,
      p_media: placeholder ? null : (day.media ?? null),
      p_game: placeholder ? null : (day.game ?? null),
    });
    if (placeholder) continue;
    for (const file of dayMediaFiles(day)) {
      const source = path.join(contentDir, "media", file);
      // Only drafts can reach here with a missing file (validation rejects it for ready days).
      if (!existsSync(source)) {
        report.skippedMissing.push(`day ${day.day}: media/${file}`);
        continue;
      }
      const { error } = await admin.storage
        .from("calendar-media")
        .upload(`${calendarId}/${day.id}/${file}`, readFileSync(source), {
          upsert: true,
          contentType: CONTENT_TYPES[path.extname(file).toLowerCase()],
        });
      if (error) throw new Error(`Upload of ${file} for day ${day.day} failed: ${error.message}`);
      report.uploaded.push(`day ${day.day}: media/${file}`);
    }
  }
  return report;
}

export type StoredDay = { day_number: number; id: string; status: "draft" | "ready" };

/** Days already stored for a calendar (empty for a new calendar). */
export async function storedDays(admin: SupabaseClient, calendarId: string): Promise<StoredDay[]> {
  return ((await rpc(admin, "admin_day_statuses", { p_calendar_id: calendarId })) ?? []) as StoredDay[];
}

export { rpc as adminRpc };
