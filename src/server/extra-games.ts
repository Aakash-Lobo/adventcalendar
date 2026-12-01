import "server-only";
import { existsSync } from "node:fs";
import path from "node:path";
import { validateExtraGamesDir } from "@/lib/content/extra-games-load";
import { validateContentDir } from "@/lib/content/load";
import { isExtraDayGame, type GameConfig } from "@/lib/contracts/games";

/**
 * The extra-games preview is development tooling. It is available in
 * `next dev`, or in a build started with EXTRA_GAMES_PREVIEW=on (the
 * extra-games browser tests). It never touches auth, Supabase, or days.
 */
export const extraGamesPreviewEnabled = () =>
  process.env.NODE_ENV === "development" || process.env.EXTRA_GAMES_PREVIEW === "on";

export const EXTRA_SOURCES = ["private", "fixtures"] as const;
export type ExtraSource = (typeof EXTRA_SOURCES)[number];

const DIRS: Record<ExtraSource, string> = {
  // Your own configs and media: gitignored, never committed.
  private: path.join(/* turbopackIgnore: true */ process.cwd(), "content", "private", "extra-games"),
  fixtures: path.join(/* turbopackIgnore: true */ process.cwd(), "content", "extra-games", "fixtures"),
};

export const extraGamesDir = (source: ExtraSource) => DIRS[source];

/** Your own games (when content/private/extra-games exists) followed by the neutral fixtures. */
export function loadExtraGames() {
  return EXTRA_SOURCES.filter((source) => source === "fixtures" || existsSync(DIRS[source])).map((source) => ({
    source,
    shownDir: path.relative(process.cwd(), DIRS[source]),
    ...validateExtraGamesDir(DIRS[source]),
  }));
}

// ───────── The six calendar games, read from day files ─────────

const CALENDAR_DIRS: Record<ExtraSource, string> = {
  // Your own calendar content (when it has a calendar.yaml), then the neutral fixtures.
  private: path.join(/* turbopackIgnore: true */ process.cwd(), "content", "private"),
  fixtures: path.join(/* turbopackIgnore: true */ process.cwd(), "content", "fixtures"),
};

export const calendarContentDir = (source: ExtraSource) => CALENDAR_DIRS[source];

export type CalendarGame = { source: ExtraSource; day: number; config: GameConfig };

/** Every day that has a game, from your calendar content (if any) and the fixtures. Read-only; no database. */
export function loadCalendarGames() {
  return EXTRA_SOURCES.filter((source) => existsSync(path.join(CALENDAR_DIRS[source], "calendar.yaml"))).map((source) => {
    const result = validateContentDir(CALENDAR_DIRS[source]);
    const games: CalendarGame[] = (result.content?.days ?? []).flatMap((d) =>
      d.game && !isExtraDayGame(d.game) ? [{ source, day: d.day, config: d.game }] : [],
    );
    return { source, shownDir: path.relative(process.cwd(), CALENDAR_DIRS[source]), games, issues: result.issues };
  });
}
