import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { parse as parseYaml, YAMLParseError } from "yaml";
import type { z } from "zod";
import {
  calendarSettingsSchema,
  DAY_COUNT,
  dayFrontmatterSchema,
  type CalendarContent,
  type CalendarSettings,
  type DayDefinition,
} from "@/lib/contracts/calendar";

/** One problem found in a content folder, pointing at the file, day, and field. */
export type ValidationIssue = {
  file: string;
  day?: number;
  field?: string;
  message: string;
};

export type ValidationResult =
  | { ok: true; issues: []; content: CalendarContent }
  | { ok: false; issues: ValidationIssue[]; content?: undefined };

const DAY_FILE = /^(\d{2})\.md$/;

export const dayFileName = (day: number) => `${String(day).padStart(2, "0")}.md`;

/** Split a Markdown file into YAML front matter and body. Front matter is required. */
export function splitFrontmatter(source: string): { frontmatter: string; body: string } | null {
  const text = source.replace(/^﻿/, "").replace(/\r\n/g, "\n");
  const match = /^---\n([\s\S]*?)\n---(?:\n|$)([\s\S]*)$/.exec(text);
  if (!match) return null;
  return { frontmatter: match[1] ?? "", body: (match[2] ?? "").trim() };
}

function zodIssues(error: z.ZodError, file: string, day?: number): ValidationIssue[] {
  return error.issues.map((issue) => ({
    file,
    day,
    field: issue.path.length ? issue.path.join(".") : undefined,
    message: issue.message,
  }));
}

function parseYamlSafe(source: string, file: string, issues: ValidationIssue[], day?: number): unknown {
  try {
    return parseYaml(source);
  } catch (err) {
    const message = err instanceof YAMLParseError ? err.message.split("\n")[0] : "Could not read YAML";
    issues.push({ file, day, message: `Invalid YAML: ${message}` });
    return undefined;
  }
}

/** Every media file a day refers to, with the field it came from. */
function mediaReferences(day: DayDefinition): { field: string; file: string }[] {
  const refs: { field: string; file: string }[] = [];
  if (day.media?.photo) refs.push({ field: "media.photo.file", file: day.media.photo.file });
  if (day.media?.audio) refs.push({ field: "media.audio.file", file: day.media.audio.file });
  const game = day.game;
  if (game?.type === "memory") {
    game.cards.forEach((card, i) => {
      if ("file" in card) refs.push({ field: `game.cards.${i}.file`, file: card.file });
    });
  }
  if (game?.type === "picture" && game.photo) refs.push({ field: "game.photo.file", file: game.photo.file });
  return refs;
}

/**
 * Validate a content folder:
 *   <dir>/calendar.yaml
 *   <dir>/days/01.md … 24.md
 *   <dir>/media/…            (optional; only files referenced by days)
 *
 * Draft days may have an empty message. Ready days must be complete.
 */
export function validateContentDir(dir: string): ValidationResult {
  const issues: ValidationIssue[] = [];

  // Settings
  const settingsFile = "calendar.yaml";
  let settings: CalendarSettings | undefined;
  const settingsPath = path.join(dir, settingsFile);
  if (!existsSync(settingsPath)) {
    issues.push({ file: settingsFile, message: "Missing settings file" });
  } else {
    const raw = parseYamlSafe(readFileSync(settingsPath, "utf8"), settingsFile, issues);
    if (raw !== undefined) {
      const parsed = calendarSettingsSchema.safeParse(raw);
      if (parsed.success) settings = parsed.data;
      else issues.push(...zodIssues(parsed.error, settingsFile));
    }
  }

  // Days
  const daysDir = path.join(dir, "days");
  const days: DayDefinition[] = [];
  if (!existsSync(daysDir) || !statSync(daysDir).isDirectory()) {
    issues.push({ file: "days/", message: "Missing days folder" });
  } else {
    const files = readdirSync(daysDir).filter((f) => f.endsWith(".md"));
    for (const f of files) {
      if (!DAY_FILE.test(f)) {
        issues.push({ file: `days/${f}`, message: "Day files must be named 01.md … 24.md" });
      }
    }
    for (let n = 1; n <= DAY_COUNT; n++) {
      if (!files.includes(dayFileName(n))) {
        issues.push({ file: `days/${dayFileName(n)}`, day: n, message: "Missing day file" });
      }
    }

    const seenIds = new Map<string, string>();
    const seenDays = new Map<number, string>();
    for (const f of files.filter((name) => DAY_FILE.test(name)).sort()) {
      const file = `days/${f}`;
      const fileDay = Number(DAY_FILE.exec(f)?.[1]);
      const split = splitFrontmatter(readFileSync(path.join(daysDir, f), "utf8"));
      if (!split) {
        issues.push({ file, day: fileDay, message: "Missing front matter (the block between --- lines at the top)" });
        continue;
      }
      const raw = parseYamlSafe(split.frontmatter, file, issues, fileDay);
      if (raw === undefined) continue;
      const parsed = dayFrontmatterSchema.safeParse(raw);
      if (!parsed.success) {
        issues.push(...zodIssues(parsed.error, file, fileDay));
        continue;
      }
      const fm = parsed.data;
      if (fm.day !== fileDay) {
        issues.push({ file, day: fileDay, field: "day", message: `day is ${fm.day} but the file is ${f}` });
      }
      const dupDay = seenDays.get(fm.day);
      if (dupDay) issues.push({ file, day: fm.day, field: "day", message: `Duplicate day number (also in ${dupDay})` });
      seenDays.set(fm.day, file);
      const dupId = seenIds.get(fm.id);
      if (dupId) issues.push({ file, day: fm.day, field: "id", message: `Duplicate id "${fm.id}" (also in ${dupId})` });
      seenIds.set(fm.id, file);

      if (fm.status === "ready" && split.body.length === 0) {
        issues.push({ file, day: fm.day, field: "message", message: "A ready day needs a message below the front matter" });
      }

      const day: DayDefinition = { ...fm, message: split.body, fileName: file };
      for (const ref of mediaReferences(day)) {
        if (!existsSync(path.join(dir, "media", ref.file))) {
          issues.push({ file, day: fm.day, field: ref.field, message: `Media file not found: media/${ref.file}` });
        }
      }
      days.push(day);
    }
  }

  if (issues.length > 0 || !settings) {
    return { ok: false, issues };
  }
  days.sort((a, b) => a.day - b.day);
  return { ok: true, issues: [], content: { settings, days } };
}

export function formatIssue(issue: ValidationIssue): string {
  const where = [issue.file, issue.day !== undefined ? `day ${issue.day}` : null, issue.field]
    .filter(Boolean)
    .join(" › ");
  return `${where}: ${issue.message}`;
}
