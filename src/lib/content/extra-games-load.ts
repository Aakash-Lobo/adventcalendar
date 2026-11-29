import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { parse as parseYaml } from "yaml";
import { extraGameConfigSchema, extraMediaFiles, type ExtraGameConfig } from "@/lib/contracts/extra-games";
import type { ValidationIssue } from "./load";

/** One extra-game config file, e.g. `01-loves-me.yaml`. */
export type ExtraGameEntry = { id: string; file: string; config: ExtraGameConfig };

export type ExtraGamesResult =
  | { ok: true; games: ExtraGameEntry[]; issues: [] }
  | { ok: false; games: ExtraGameEntry[]; issues: ValidationIssue[] };

const GAME_FILE = /^[a-z0-9][a-z0-9-]*\.ya?ml$/;

/**
 * Validates a folder of extra-game configs: one YAML file per game, with any
 * photos or audio in `<dir>/media/`. Valid files are returned even when
 * others fail, so a preview can still show them.
 */
export function validateExtraGamesDir(dir: string): ExtraGamesResult {
  const issues: ValidationIssue[] = [];
  const games: ExtraGameEntry[] = [];
  if (!existsSync(dir) || !statSync(dir).isDirectory()) {
    return { ok: false, games, issues: [{ file: dir, message: "Folder not found" }] };
  }

  const files = readdirSync(dir)
    .filter((f) => /\.ya?ml$/.test(f))
    .sort();
  if (files.length === 0) issues.push({ file: dir, message: "No .yaml game files found" });

  for (const file of files) {
    if (!GAME_FILE.test(file)) {
      issues.push({ file, message: "Name files with lowercase letters, numbers, and dashes, e.g. 01-loves-me.yaml" });
      continue;
    }
    let raw: unknown;
    try {
      raw = parseYaml(readFileSync(path.join(dir, file), "utf8"));
    } catch (err) {
      issues.push({ file, message: `YAML could not be read: ${(err as Error).message.split("\n")[0]}` });
      continue;
    }
    if (JSON.stringify(raw ?? null).includes("[[")) {
      issues.push({ file, message: "Replace every [[placeholder]] from the template" });
      continue;
    }
    const parsed = extraGameConfigSchema.safeParse(raw);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        issues.push({ file, field: issue.path.length ? issue.path.map(String).join(".") : undefined, message: issue.message });
      }
      continue;
    }
    const missing = extraMediaFiles(parsed.data).filter((m) => !existsSync(path.join(dir, "media", m.file)));
    if (missing.length) {
      for (const m of missing) issues.push({ file, field: m.field, message: `Missing media file media/${m.file}` });
      continue;
    }
    games.push({ id: file.replace(/\.ya?ml$/, ""), file, config: parsed.data });
  }

  return issues.length ? { ok: false, games, issues } : { ok: true, games, issues: [] };
}
