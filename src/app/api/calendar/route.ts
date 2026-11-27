import type { CalendarStatus } from "@/lib/contracts/api";
import { json } from "@/server/http";
import { callRecipient } from "@/server/recipient";

export const dynamic = "force-dynamic";

/** Non-spoiling calendar metadata: day numbers, unlock times, states. */
export async function GET() {
  const result = await callRecipient<CalendarStatus>("get_calendar_status");
  if (!result.ok) return json({ error: result.error }, result.status);
  return json(result.data);
}
