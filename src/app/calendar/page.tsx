import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { CalendarStatus } from "@/lib/contracts/api";
import { THEME_COOKIE, themeIdSchema } from "@/lib/contracts/theme";
import { callRecipient } from "@/server/recipient";
import { CalendarApp } from "./CalendarApp";

export const dynamic = "force-dynamic";

/**
 * The creator/development colour comparison. Always on in `next dev`; on a
 * deployed preview only with THEME_PREVIEW=on. Never set it for the
 * recipient's production site. It changes colours only, never access.
 */
const themePreview = process.env.NODE_ENV === "development" || process.env.THEME_PREVIEW === "on";

// Server-rendered with non-spoiling status only; day content is fetched when
// a drawer is opened.
export default async function CalendarPage() {
  const result = await callRecipient<CalendarStatus>("get_calendar_status");
  if (!result.ok) {
    if (result.status === 401) redirect("/");
    throw new Error("Calendar unavailable");
  }
  // The recipient always sees the configured colour; a preview may show the last compared one.
  const configured = result.data.calendar.settings.appearance.theme;
  const saved = themeIdSchema.safeParse((await cookies()).get(THEME_COOKIE)?.value);
  const initialTheme = themePreview && saved.success ? saved.data : configured;
  return <CalendarApp initialStatus={result.data} themePreview={themePreview} initialTheme={initialTheme} />;
}
