import { z } from "zod";
import { isSameOrigin, json } from "@/server/http";
import { createRecipientClient } from "@/server/supabase";

const bodySchema = z.object({ everywhere: z.boolean().default(false) });

/** Sign out this device, or every device ("sign out everywhere"). */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return json({ error: "forbidden" }, 403);
  const body = bodySchema.safeParse(await request.json().catch(() => ({})));
  const everywhere = body.success ? body.data.everywhere : false;

  const supabase = await createRecipientClient();
  const { data } = await supabase.auth.getClaims();
  if (data?.claims?.sub) {
    await supabase.rpc("app_session_end", { p_everywhere: everywhere });
  }
  // Revokes the provider refresh token(s) and clears the auth cookies.
  await supabase.auth.signOut({ scope: everywhere ? "global" : "local" });
  return json({ ok: true });
}
