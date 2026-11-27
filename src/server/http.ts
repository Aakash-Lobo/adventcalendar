import "server-only";
import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { serverEnv } from "./env";

/** Private responses are never cached by browsers, proxies, or the CDN. */
export const NO_STORE_HEADERS = {
  "Cache-Control": "private, no-store, max-age=0",
  Vary: "Cookie",
} as const;

export function json(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: NO_STORE_HEADERS });
}

/** Mutations must come from this site's own origin. */
export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  return origin !== null && origin === serverEnv().APP_ORIGIN;
}

/**
 * Client IP for throttling. On Vercel, x-forwarded-for is set by the platform
 * (client-supplied values are overwritten). Only a SHA-256 hash is stored.
 */
export function clientKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const ip = forwarded || request.headers.get("x-real-ip") || "unknown";
  return createHash("sha256").update(ip).digest("hex");
}
