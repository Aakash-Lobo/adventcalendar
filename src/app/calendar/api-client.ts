import type {
  CalendarStatus,
  DayResponse,
  IntroResponse,
  ProgressAction,
  ProgressResponse,
} from "@/lib/contracts/api";
import type { TreeDecoration } from "@/lib/contracts/games";

/**
 * Browser calls to this app's own route handlers. Network failures and server
 * errors are reported as `error`, never treated as success or as an unlock.
 */
export type ApiResult<T> =
  | { kind: "ok"; data: T }
  | { kind: "unauthorized" }
  | { kind: "unavailable"; data: unknown }
  | { kind: "error" };

async function call<T>(path: string, init?: RequestInit): Promise<ApiResult<T>> {
  try {
    const res = await fetch(path, { cache: "no-store", ...init });
    if (res.status === 401) return { kind: "unauthorized" };
    if (res.status === 403) return { kind: "unavailable", data: await res.json().catch(() => null) };
    if (!res.ok) return { kind: "error" };
    return { kind: "ok", data: (await res.json()) as T };
  } catch {
    return { kind: "error" };
  }
}

const post = (body: unknown): RequestInit => ({
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

export const fetchStatus = () => call<CalendarStatus>("/api/calendar");
export const fetchDay = (day: number) => call<DayResponse>(`/api/days/${day}`);
export const fetchMediaUrl = (day: number, file: string) =>
  call<{ url: string }>(`/api/days/${day}/media?file=${encodeURIComponent(file)}`);
export const saveProgress = (day: number, action: ProgressAction, output?: TreeDecoration) =>
  call<ProgressResponse>(`/api/days/${day}/progress`, post(output ? { action, output } : { action }));
export const finishIntro = () => call<IntroResponse>("/api/intro", post({}));
