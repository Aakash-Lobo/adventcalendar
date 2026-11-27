import { progressRequestSchema, type ProgressResponse } from "@/lib/contracts/api";
import { parseDayParam } from "@/lib/day-param";
import { isSameOrigin, json } from "@/server/http";
import { callRecipient } from "@/server/recipient";

export const dynamic = "force-dynamic";

/**
 * Record a progress action for an available day. The database applies it
 * atomically and idempotently and re-checks the session and day lock.
 */
export async function POST(request: Request, ctx: { params: Promise<{ day: string }> }) {
  if (!isSameOrigin(request)) return json({ error: "forbidden" }, 403);
  const day = parseDayParam((await ctx.params).day);
  if (day === null) return json({ error: "not_found" }, 404);
  const body = progressRequestSchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return json({ error: "bad_request" }, 400);

  const result = await callRecipient<ProgressResponse>("record_progress", {
    p_day: day,
    p_action: body.data.action,
    p_output: body.data.action === "complete" ? (body.data.output ?? null) : null,
  });
  if (!result.ok) return json({ error: result.error }, result.status);
  return json(result.data);
}
