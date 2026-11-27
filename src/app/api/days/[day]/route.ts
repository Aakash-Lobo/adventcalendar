import { isAvailableDay, type DayResponse } from "@/lib/contracts/api";
import { parseDayParam } from "@/lib/day-param";
import { json } from "@/server/http";
import { callRecipient } from "@/server/recipient";

export const dynamic = "force-dynamic";

/** One day's content if unlocked and published; otherwise only its locked state. */
export async function GET(_request: Request, ctx: { params: Promise<{ day: string }> }) {
  const day = parseDayParam((await ctx.params).day);
  if (day === null) return json({ error: "not_found" }, 404);

  const result = await callRecipient<DayResponse>("get_day", { p_day: day });
  if (!result.ok) return json({ error: result.error }, result.status);
  if (!isAvailableDay(result.data)) return json(result.data, 403);
  return json(result.data);
}
