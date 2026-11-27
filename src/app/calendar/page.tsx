import { redirect } from "next/navigation";
import type { CalendarStatus } from "@/lib/contracts/api";
import { callRecipient } from "@/server/recipient";
import { CalendarApp } from "./CalendarApp";

export const dynamic = "force-dynamic";

// Server-rendered with non-spoiling status only; day content is fetched when
// a drawer is opened. Phase 4 builds the finished cabinet scene.
export default async function CalendarPage() {
  const result = await callRecipient<CalendarStatus>("get_calendar_status");
  if (!result.ok) {
    if (result.status === 401) redirect("/");
    throw new Error("Calendar unavailable");
  }
  return <CalendarApp initialStatus={result.data} />;
}
