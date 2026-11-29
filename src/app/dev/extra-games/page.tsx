import { notFound } from "next/navigation";
import { formatIssue } from "@/lib/content/load";
import { THEME_IDS, type ThemeId } from "@/lib/contracts/theme";
import { extraGamesPreviewEnabled, loadExtraGames } from "@/server/extra-games";
import { ExtraGamesPreview } from "./ExtraGamesPreview";

// Development-only playground for the six extra games. A 404 unless running
// `next dev` or started with EXTRA_GAMES_PREVIEW=on. It reads only the neutral
// fixtures and your local content/private/extra-games folder, never days,
// progress, auth, or Supabase. Edit a YAML file and refresh to see it.
export const dynamic = "force-dynamic";

type Search = Promise<Record<string, string | string[] | undefined>>;

export default async function ExtraGamesPage({ searchParams }: { searchParams: Search }) {
  if (!extraGamesPreviewEnabled()) notFound();

  const params = await searchParams;
  const sources = loadExtraGames();
  const games = sources.flatMap(({ source, games }) =>
    games.map(({ id, config }) => ({ id: `${source}/${id}`, source, config })),
  );
  const issues = sources.flatMap(({ shownDir, issues }) => issues.map((i) => `${shownDir} › ${formatIssue(i)}`));

  const theme = THEME_IDS.find((t) => t === params.theme) ?? ("forest-gold" satisfies ThemeId);
  const requested = typeof params.game === "string" ? params.game : undefined;
  // ?game= takes an id, "<source>/<type>", or a type (your own version of a type comes first).
  const game =
    games.find((g) => g.id === requested || `${g.source}/${g.config.type}` === requested || g.config.type === requested)?.id ??
    games[0]?.id ??
    null;

  return (
    <ExtraGamesPreview
      games={games}
      issues={issues}
      dirs={sources.map((s) => s.shownDir)}
      initialGame={game}
      initialTheme={theme}
      initialReduced={params.reduced === "1"}
    />
  );
}
