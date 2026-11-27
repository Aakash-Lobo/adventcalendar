import type { TreeDecoration } from "./games";

/** Game/activity outcome for a day. `completed` must never be downgraded by a later skip. */
export type ActivityStatus = "none" | "skipped" | "completed";

/** Database-backed progress for one day. The database is the source of truth. */
export type ProgressRecord = {
  recipientId: string;
  calendarId: string;
  dayId: string;
  /** First time the drawer was opened (ISO 8601, server time). Counts toward "N of 24 opened". */
  openedAt: string | null;
  /** First time the message was revealed (ISO 8601, server time). */
  revealedAt: string | null;
  activityStatus: ActivityStatus;
  /** Optional saved output, e.g. the final tree decoration. */
  activityOutput: TreeDecoration | null;
};

/** Calendar-wide recipient state shared across devices. */
export type RecipientCalendarState = {
  recipientId: string;
  calendarId: string;
  /** Set once the first-ever cabinet opening was completed or skipped; later logins use the short opening. */
  firstOpeningDoneAt: string | null;
};

/** Server-side application session with a fixed seven-day absolute lifetime. */
export type ApplicationSession = {
  id: string;
  providerSessionId: string;
  recipientId: string;
  createdAt: string;
  /** Absolute deadline; token refresh never extends it. */
  expiresAt: string;
  revokedAt: string | null;
};

export const SESSION_LIFETIME_MS = 7 * 24 * 60 * 60 * 1000;

/** States a drawer can be shown in. `waiting` = unlock time passed but the day is not yet published. */
export type DrawerState = "locked" | "waiting" | "available" | "opened";

/** Lattice merge for activity status: completion wins over skip, skip over none. */
export function mergeActivityStatus(current: ActivityStatus, incoming: ActivityStatus): ActivityStatus {
  const rank: Record<ActivityStatus, number> = { none: 0, skipped: 1, completed: 2 };
  return rank[incoming] > rank[current] ? incoming : current;
}
