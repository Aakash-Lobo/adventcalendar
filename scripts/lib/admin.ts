/**
 * Shared helpers for setup/import scripts. These are the ONLY places that use
 * SUPABASE_SECRET_KEY; request-handling code never does.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { CalendarContent, DayDefinition } from "../../src/lib/contracts/calendar";

export function loadLocalEnv() {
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
  const files = new Set<string>();
  if (day.media?.photo) files.add(day.media.photo.file);
  if (day.media?.audio) files.add(day.media.audio.file);
  if (day.game?.type === "memory") for (const c of day.game.cards) if ("file" in c) files.add(c.file);
  if (day.game?.type === "picture" && day.game.photo) files.add(day.game.photo.file);
  return [...files];
}

async function rpc(admin: SupabaseClient, fn: string, args: Record<string, unknown>) {
  const { error } = await admin.rpc(fn, args);
  if (error) throw new Error(`${fn} failed: ${error.message}`);
}

/**
 * Upsert the calendar, its days (by stable id, never touching progress), and
 * each day's referenced media into the private bucket at <calendar>/<day-id>/<file>.
 */
export async function upsertContent(admin: SupabaseClient, content: CalendarContent, contentDir: string) {
  const { settings, days } = content;
  await rpc(admin, "admin_upsert_calendar", {
    p_id: settings.calendarId,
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
    await rpc(admin, "admin_upsert_day", {
      p_calendar_id: settings.calendarId,
      p_id: day.id,
      p_day: day.day,
      p_status: day.status,
      p_title: day.title ?? null,
      p_message: day.message,
      p_media: day.media ?? null,
      p_game: day.game ?? null,
    });
    for (const file of dayMediaFiles(day)) {
      const bytes = readFileSync(path.join(contentDir, "media", file));
      const { error } = await admin.storage
        .from("calendar-media")
        .upload(`${settings.calendarId}/${day.id}/${file}`, bytes, {
          upsert: true,
          contentType: CONTENT_TYPES[path.extname(file).toLowerCase()],
        });
      if (error) throw new Error(`Upload of ${file} for day ${day.day} failed: ${error.message}`);
    }
  }
}
