import { notFound } from "next/navigation";
import { formatIssue } from "@/lib/content/load";
import { THEME_IDS, type ThemeId } from "@/lib/contracts/theme";
import { extraGamesPreviewEnabled, loadCalendarGames, loadExtraGames } from "@/server/extra-games";
import { ExtraGamesPreview } from "./ExtraGamesPreview";

// Development-only playground for every game: the six calendar games (from the day files
// in content/fixtures, and content/private when it has a calendar.yaml) and the extra games
// (content/extra-games/fixtures and content/private/extra-games). A 404 unless running
// `next dev` or started with EXTRA_GAMES_PREVIEW=on. It never touches progress, auth, or
// Supabase. Edit a file and refresh to see it.
export const dynamic = "force-dynamic";

type Search = Promise<Record<string, string | string[] | undefined>>;

export default async function ExtraGamesPage({ searchParams }: { searchParams: Search }) {
  if (!extraGamesPreviewEnabled()) notFound();

  const params = await searchParams;
  const sources = loadExtraGames();
  const games = sources.flatMap(({ source, games }) =>
    games.map(({ id, config }) => ({ id: `${source}/${id}`, source, config })),
  );
  const calendarSources = loadCalendarGames();
  const calendarGames = calendarSources.flatMap(({ source, games }) =>
    games.map(({ day, config }) => ({ id: `calendar/${source}/day-${String(day).padStart(2, "0")}`, source, day, config })),
  );
  const issues = [...calendarSources, ...sources].flatMap(({ shownDir, issues }) =>
    issues.map((i) => `${shownDir} › ${formatIssue(i)}`),
  );

  const theme = THEME_IDS.find((t) => t === params.theme) ?? ("forest-gold" satisfies ThemeId);
  const requested = typeof params.game === "string" ? params.game : undefined;
  // ?game= takes an id, "<source>/<type>", or a type (your own version of a type comes first);
  // for a calendar game, "calendar/<source>/day-NN" or "calendar/<type>".
  const game =
    games.find((g) => g.id === requested || `${g.source}/${g.config.type}` === requested || g.config.type === requested)?.id ??
    calendarGames.find((g) => g.id === requested || `calendar/${g.config.type}` === requested)?.id ??
    games[0]?.id ??
    null;

  return (
    <ExtraGamesPreview
      games={games}
      calendarGames={calendarGames}
      issues={issues}
      dirs={[...calendarSources, ...sources].map((s) => s.shownDir)}
      initialGame={game}
      initialTheme={theme}
      initialReduced={params.reduced === "1"}
    />
  );
}
