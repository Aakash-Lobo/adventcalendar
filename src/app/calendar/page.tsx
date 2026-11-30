import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { CalendarStatus } from "@/lib/contracts/api";
import { THEME_COOKIE, themeIdSchema } from "@/lib/contracts/theme";
import { callRecipient } from "@/server/recipient";
import { CalendarApp } from "./CalendarApp";

export const dynamic = "force-dynamic";

// Server-rendered with non-spoiling status only; day content is fetched when
// a drawer is opened.
export default async function CalendarPage() {
  const result = await callRecipient<CalendarStatus>("get_calendar_status");
  if (!result.ok) {
    if (result.status === 401) redirect("/");
    throw new Error("Calendar unavailable");
  }
  // The configured colour is the default; a colour chosen on this device replaces it.
  const configured = result.data.calendar.settings.appearance.theme;
  const saved = themeIdSchema.safeParse((await cookies()).get(THEME_COOKIE)?.value);
  const initialTheme = saved.success ? saved.data : configured;
  return <CalendarApp initialStatus={result.data} initialTheme={initialTheme} />;
}
