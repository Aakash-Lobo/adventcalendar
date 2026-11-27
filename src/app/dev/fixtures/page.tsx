import { notFound } from "next/navigation";
import { formatIssue } from "@/lib/content/load";
import { loadFixtureContent } from "@/server/fixtures";
import { FixtureViewer, type FixtureDaySummary } from "./FixtureViewer";

// Development-only viewer for the synthetic fixtures. In any non-development
// build this route is a 404, so it can never become an unauthenticated
// production route. It never reads content/private.
export const dynamic = "force-dynamic";

export default function DevFixturesPage() {
  if (process.env.NODE_ENV !== "development") notFound();

  const result = loadFixtureContent();
  if (!result.ok) {
    return (
      <main style={{ padding: 24 }}>
        <h1>Fixture validation failed</h1>
        <ul>
          {result.issues.map((issue, i) => (
            <li key={i}>{formatIssue(issue)}</li>
          ))}
        </ul>
      </main>
    );
  }

  const { settings, days } = result.content;
  const summaries: FixtureDaySummary[] = days.map((d) => ({
    day: d.day,
    id: d.id,
    status: d.status,
    title: d.title ?? null,
    gameType: d.game?.type ?? null,
    hasPhoto: Boolean(d.media?.photo),
    message: d.message,
  }));

  return <FixtureViewer title={settings.title} initialTheme={settings.appearance.theme} days={summaries} />;
}
