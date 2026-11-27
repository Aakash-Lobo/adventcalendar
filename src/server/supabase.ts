import "server-only";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { authCookieOptions, withAuthCookieOptions } from "@/lib/auth-cookies";
import { serverEnv } from "./env";

/**
 * Supabase client acting as the signed-in recipient, backed by HttpOnly
 * cookies. Server-only: there is no browser Supabase client in this app.
 */
export async function createRecipientClient() {
  const env = serverEnv();
  const cookieStore = await cookies();
  return createServerClient(env.SUPABASE_URL, env.SUPABASE_PUBLISHABLE_KEY, {
    cookieOptions: authCookieOptions(env.APP_ORIGIN),
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (toSet) => {
        try {
          for (const { name, value, options } of toSet) {
            cookieStore.set(name, value, withAuthCookieOptions(options, env.APP_ORIGIN));
          }
        } catch {
          // Called from a Server Component, where cookies are read-only.
          // The proxy refreshes sessions before rendering.
        }
      },
    },
  });
}

/** Session-less client for anonymous calls (login throttling). */
export function createAnonClient() {
  const env = serverEnv();
  return createClient(env.SUPABASE_URL, env.SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
