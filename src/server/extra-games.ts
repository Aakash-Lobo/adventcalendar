import "server-only";
import { existsSync } from "node:fs";
import path from "node:path";
import { validateExtraGamesDir } from "@/lib/content/extra-games-load";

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
  private: path.join(process.cwd(), "content", "private", "extra-games"),
  fixtures: path.join(process.cwd(), "content", "extra-games", "fixtures"),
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
