import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { authCookieOptions, withAuthCookieOptions } from "@/lib/auth-cookies";

/**
 * Refreshes the recipient's Supabase session cookies before pages render and
 * marks private paths as uncacheable. Authorization itself is enforced by the
 * route handlers and database functions, never by this proxy alone.
 */
export async function proxy(request: NextRequest) {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  const origin = process.env.APP_ORIGIN ?? "";
  let response = NextResponse.next({ request });

  if (url && key) {
    const supabase = createServerClient(url, key, {
      cookieOptions: authCookieOptions(origin),
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (toSet) => {
          for (const { name, value } of toSet) request.cookies.set(name, value);
          response = NextResponse.next({ request });
          for (const { name, value, options } of toSet) {
            response.cookies.set(name, value, withAuthCookieOptions(options, origin));
          }
        },
      },
    });
    await supabase.auth.getClaims();
  }

  const path = request.nextUrl.pathname;
  if (path.startsWith("/api/") || path.startsWith("/calendar")) {
    response.headers.set("Cache-Control", "private, no-store, max-age=0");
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon\\.ico|.*\\.(?:png|jpg|jpeg|webp|avif|svg|woff2?)$).*)"],
};
