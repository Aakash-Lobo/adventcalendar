import { z } from "zod";
import { serverEnv } from "@/server/env";
import { clientKey, isSameOrigin, json } from "@/server/http";
import { createAnonClient, createRecipientClient } from "@/server/supabase";

const bodySchema = z.object({ password: z.string().min(1).max(200) });

/** Every failure looks the same: wrong password, throttled, or misconfigured. */
const INVALID = () => json({ error: "invalid_login" }, 401);

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return json({ error: "forbidden" }, 403);

  const body = bodySchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return INVALID();

  // Durable throttle: 5 attempts per 15 minutes per client IP, in the database.
  const anon = createAnonClient();
  const attempt = await anon.rpc("login_attempt_begin", { p_client_key: clientKey(request) });
  if (attempt.error) {
    console.error("Login throttle check failed", { code: attempt.error.code });
    return json({ error: "server_error" }, 500);
  }
  const attemptId = attempt.data as string | null;
  if (!attemptId) return INVALID();

  const supabase = await createRecipientClient();
  const signIn = await supabase.auth.signInWithPassword({
    email: serverEnv().RECIPIENT_ACCOUNT_EMAIL,
    password: body.data.password,
  });
  if (signIn.error || !signIn.data.session) return INVALID();

  const started = await supabase.rpc("app_session_start");
  if (started.error) {
    await supabase.auth.signOut({ scope: "local" });
    console.error("Application session could not start", { code: started.error.code });
    return INVALID();
  }

  await anon.rpc("login_attempt_succeeded", { p_attempt_id: attemptId });
  return json({ ok: true, expiresAt: started.data as string });
}
