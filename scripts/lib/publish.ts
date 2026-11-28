/**
 * Core of content:publish and content:preview, shared with the integration
 * tests. Both validate the whole folder first; any error publishes nothing.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { formatIssue, validateContentDir, zonedInstant, type ValidationIssue } from "../../src/lib/content/load";
import type { CalendarContent } from "../../src/lib/contracts/calendar";
import { adminRpc, storedDays, upsertContent, type UpsertReport } from "./admin";

export class PublishError extends Error {
  constructor(
    message: string,
    readonly details: string[] = [],
  ) {
    super(message);
  }
}

const PREVIEW_SUFFIX = "-preview";

export type PublishOptions = {
  /** Validate and report only; write nothing. */
  dryRun?: boolean;
  /** Allow turning a published (ready) day back into a draft, which hides it from the recipient. */
  allowUnpublish?: boolean;
  /** DEPLOYMENT_STAGE of the target; fixture content is refused in production. */
  stage?: string;
};

export type PublishResult = {
  calendarId: string;
  ready: number[];
  drafts: number[];
  warnings: ValidationIssue[];
  media: UpsertReport;
  dryRun: boolean;
};

function validated(dir: string): { content: CalendarContent; warnings: ValidationIssue[] } {
  const result = validateContentDir(dir);
  if (!result.ok) {
    throw new PublishError(
      `${result.issues.length} problem(s) found — nothing was published`,
      result.issues.map(formatIssue),
    );
  }
  return { content: result.content, warnings: result.warnings };
}

/**
 * Publish a content folder: ready days with their content and media; draft
 * days only as content-free placeholders (the recipient sees the waiting note
 * once they unlock). Days are matched by stable id, so progress is kept.
 */
export async function publishContent(admin: SupabaseClient, dir: string, options: PublishOptions = {}): Promise<PublishResult> {
  const { content, warnings } = validated(dir);
  const { settings, days } = content;

  if (settings.calendarId.endsWith(PREVIEW_SUFFIX)) {
    throw new PublishError(`calendarId must not end in "${PREVIEW_SUFFIX}" (reserved for local previews)`);
  }
  if (options.stage === "production") {
    const synthetic =
      /^(fixture|example)-/.test(settings.calendarId) ||
      days.some((d) => d.message.includes("[Fixture]") || d.message.includes("[Example]"));
    if (synthetic) throw new PublishError("This is synthetic fixture/example content; it is never published to production");
  }

  // Compare with what is already stored before writing anything.
  const stored = await storedDays(admin, settings.calendarId);
  const problems: string[] = [];
  for (const day of days) {
    const existing = stored.find((s) => s.day_number === day.day);
    if (existing && existing.id !== day.id) {
      problems.push(
        `${day.fileName}: id is "${day.id}" but day ${day.day} was published as "${existing.id}". Keep the original id so progress is kept.`,
      );
    }
    const sameId = stored.find((s) => s.id === day.id);
    if (sameId && sameId.day_number !== day.day) {
      problems.push(`${day.fileName}: id "${day.id}" is already used by day ${sameId.day_number}.`);
    }
    if (existing?.status === "ready" && day.status === "draft" && !options.allowUnpublish) {
      problems.push(
        `${day.fileName}: day ${day.day} is already published; status: draft would hide it from the recipient. Use --allow-unpublish if that is intended.`,
      );
    }
  }
  if (problems.length) throw new PublishError("Publishing would change existing days — nothing was published", problems);

  const result: PublishResult = {
    calendarId: settings.calendarId,
    ready: days.filter((d) => d.status === "ready").map((d) => d.day),
    drafts: days.filter((d) => d.status === "draft").map((d) => d.day),
    warnings,
    media: { uploaded: [], skippedMissing: [] },
    dryRun: !!options.dryRun,
  };
  if (options.dryRun) return result;
  result.media = await upsertContent(admin, content, dir, { drafts: "placeholder" });
  return result;
}

export type PreviewOptions = {
  /** The moment the preview behaves as if it were; defaults to now. */
  simulatedNow?: Date;
  /** Keep drafts as drafts (shows the waiting note) instead of opening them. */
  hideDrafts?: boolean;
  /** Keep the preview's previous progress instead of starting fresh. */
  keepProgress?: boolean;
  /** Link this auth user (the development recipient) to the preview. */
  recipientUserId?: string;
};

export type PreviewResult = { calendarId: string; warnings: ValidationIssue[]; media: UpsertReport; simulatedNow: Date };

export function previewCalendarId(calendarId: string): string {
  return `${calendarId.slice(0, 63 - PREVIEW_SUFFIX.length).replace(/-+$/, "")}${PREVIEW_SUFFIX}`;
}

/** Simulated "now" for --day N (noon on December N) or --date YYYY-MM-DD[THH:MM], in the calendar's timezone. */
export function parseSimulatedNow(
  input: { day?: string; date?: string },
  year: number,
  timeZone: string,
): Date | undefined {
  if (input.day !== undefined) {
    const n = Number(input.day);
    if (!Number.isInteger(n) || n < 1 || n > 31) throw new PublishError("--day must be a December day number such as 8");
    return zonedInstant(timeZone, year, 12, n, 12);
  }
  if (input.date !== undefined) {
    const m = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?$/.exec(input.date);
    if (!m) throw new PublishError("--date must look like 2026-12-08 or 2026-12-08T23:59");
    return zonedInstant(timeZone, Number(m[1]), Number(m[2]), Number(m[3]), Number(m[4] ?? 12), Number(m[5] ?? 0));
  }
  return undefined;
}

/**
 * Load a content folder into a separate "<calendarId>-preview" calendar on the
 * DEVELOPMENT database, with every unlock moved as if it were simulatedNow.
 * Drafts are opened (unless hideDrafts) so unfinished days can be checked.
 */
export async function previewContent(admin: SupabaseClient, dir: string, options: PreviewOptions = {}): Promise<PreviewResult> {
  const { content, warnings } = validated(dir);
  const calendarId = previewCalendarId(content.settings.calendarId);
  if (!options.keepProgress) await adminRpc(admin, "admin_delete_calendar", { p_id: calendarId });
  const media = await upsertContent(admin, content, dir, {
    calendarId,
    drafts: options.hideDrafts ? "content" : "ready",
  });
  const simulatedNow = options.simulatedNow ?? new Date();
  await adminRpc(admin, "admin_preview_shift", { p_calendar_id: calendarId, p_simulated_now: simulatedNow.toISOString() });
  if (options.recipientUserId) {
    await adminRpc(admin, "admin_link_recipient", { p_user_id: options.recipientUserId, p_calendar_id: calendarId });
  }
  return { calendarId, warnings, media, simulatedNow };
}
