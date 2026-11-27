import type { IntroResponse } from "@/lib/contracts/api";
import { isSameOrigin, json } from "@/server/http";
import { callRecipient } from "@/server/recipient";

export const dynamic = "force-dynamic";

/** The opening introduction finished or was skipped in this login session. */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return json({ error: "forbidden" }, 403);
  const result = await callRecipient<IntroResponse>("finish_intro");
  if (!result.ok) return json({ error: result.error }, result.status);
  return json(result.data);
}
