import "server-only";
import type { PostgrestError } from "@supabase/supabase-js";
import { createRecipientClient } from "./supabase";

/**
 * The common authorization layer. Every protected route calls the database
 * through these helpers; the database functions re-check the application
 * session and compare unlock times against database time.
 */
export type RecipientResult<T> =
  | { ok: true; data: T }
  | {
      ok: false;
      status: 400 | 401 | 403 | 404 | 500;
      error: "bad_request" | "unauthorized" | "day_unavailable" | "not_found" | "server_error";
    };

function mapError(error: PostgrestError): RecipientResult<never> {
  if (error.code === "28000" || error.code === "42501" || error.code === "PGRST301" || error.code === "PGRST303") {
    return { ok: false, status: 401, error: "unauthorized" };
  }
  if (error.code === "P0002") return { ok: false, status: 404, error: "not_found" };
  if (error.code === "AC403") return { ok: false, status: 403, error: "day_unavailable" };
  if (error.code === "22023") return { ok: false, status: 400, error: "bad_request" };
  console.error("Database call failed", { code: error.code });
  return { ok: false, status: 500, error: "server_error" };
}

/** A verified recipient client, or null when there is no valid signed-in user. */
export async function recipientClient() {
  const supabase = await createRecipientClient();
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims?.sub) return null;
  return supabase;
}

export async function callRecipient<T>(fn: string, args?: Record<string, unknown>): Promise<RecipientResult<T>> {
  const supabase = await recipientClient();
  if (!supabase) return { ok: false, status: 401, error: "unauthorized" };
  const { data, error } = await supabase.rpc(fn, args);
  if (error) return mapError(error);
  return { ok: true, data: data as T };
}
