import type { CookieOptions } from "@supabase/ssr";
import { SESSION_LIFETIME_MS } from "./contracts/progress";

/**
 * Auth cookie attributes: HttpOnly, SameSite=Lax, Secure whenever the site is
 * served over HTTPS. Shared by route handlers and the proxy.
 */
export function authCookieOptions(appOrigin: string): CookieOptions {
  return {
    httpOnly: true,
    sameSite: "lax",
    secure: appOrigin.startsWith("https://"),
    path: "/",
    maxAge: SESSION_LIFETIME_MS / 1000,
  };
}

/** Apply our attributes to a cookie Supabase wants to set, keeping deletions as deletions. */
export function withAuthCookieOptions(options: CookieOptions, appOrigin: string): CookieOptions {
  return { ...options, ...authCookieOptions(appOrigin), ...(options.maxAge === 0 ? { maxAge: 0 } : {}) };
}
