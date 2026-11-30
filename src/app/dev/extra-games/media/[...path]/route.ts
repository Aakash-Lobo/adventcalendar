import { readFileSync, statSync } from "node:fs";
import path from "node:path";
import { extraMediaFiles } from "@/lib/contracts/extra-games";
import { validateExtraGamesDir } from "@/lib/content/extra-games-load";
import { mediaReferences } from "@/lib/content/load";
import {
  calendarContentDir,
  EXTRA_SOURCES,
  extraGamesDir,
  extraGamesPreviewEnabled,
  loadCalendarGames,
  type ExtraSource,
} from "@/server/extra-games";

// Serves the games preview's media only: /dev/extra-games/media/<private|fixtures>/<file> for the extra
// games, and /dev/extra-games/media/calendar/<private|fixtures>/<file> for the calendar games, only for
// files that a valid config in that folder names. Same gate as the preview page.
export const dynamic = "force-dynamic";

const TYPES: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".mp3": "audio/mpeg",
  ".m4a": "audio/mp4",
  ".ogg": "audio/ogg",
  ".wav": "audio/wav",
};

const notFound = () => new Response("Not found", { status: 404 });

export async function GET(request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  if (!extraGamesPreviewEnabled()) return notFound();
  const segments = (await params).path;
  const calendar = segments[0] === "calendar";
  const [source, ...parts] = calendar ? segments.slice(1) : segments;
  if (!EXTRA_SOURCES.includes(source as ExtraSource)) return notFound();
  const dir = calendar ? calendarContentDir(source as ExtraSource) : extraGamesDir(source as ExtraSource);
  const file = parts.join("/");

  // Only files a valid config names; those names are already checked to stay inside media/.
  const referenced = new Set(
    calendar
      ? loadCalendarGames()
          .filter((c) => c.source === source)
          .flatMap((c) => c.games.flatMap((g) => mediaReferences({ game: g.config }).map((m) => m.file)))
      : validateExtraGamesDir(dir).games.flatMap((g) => extraMediaFiles(g.config).map((m) => m.file)),
  );
  if (!referenced.has(file)) return notFound();

  const mediaDir = path.join(dir, "media");
  const full = path.resolve(mediaDir, file);
  if (!full.startsWith(mediaDir + path.sep)) return notFound();

  let size: number;
  try {
    size = statSync(full).size;
  } catch {
    return notFound();
  }
  const headers = {
    "Content-Type": TYPES[path.extname(full).toLowerCase()] ?? "application/octet-stream",
    "Accept-Ranges": "bytes",
    "Cache-Control": "no-store",
  };
  const body = readFileSync(full);

  // Byte ranges, so audio can seek.
  const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get("range") ?? "");
  if (range && (range[1] || range[2])) {
    const start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]));
    const end = range[1] && range[2] ? Math.min(size - 1, Number(range[2])) : size - 1;
    if (start > end || start >= size) {
      return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
    }
    return new Response(body.subarray(start, end + 1), {
      status: 206,
      headers: { ...headers, "Content-Range": `bytes ${start}-${end}/${size}`, "Content-Length": String(end - start + 1) },
    });
  }
  return new Response(body, { headers: { ...headers, "Content-Length": String(size) } });
}
