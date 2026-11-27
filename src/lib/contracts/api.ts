import { z } from "zod";
import type { CalendarSettings, DayFrontmatter } from "./calendar";
import { treeDecorationSchema, type TreeDecoration } from "./games";
import type { ActivityStatus, DrawerState } from "./progress";

/** Non-spoiling calendar metadata returned by GET /api/calendar. */
export type CalendarStatus = {
  /** Trusted server (database) time; never derive locks from the device clock. */
  serverNow: string;
  calendar: {
    id: string;
    year: number;
    timezone: string;
    settings: Pick<CalendarSettings, "title" | "names" | "language" | "appearance" | "text">;
  };
  /** Set once the first-ever opening was completed or skipped (on any device). */
  firstOpeningDoneAt: string | null;
  /** True until this login session has completed or skipped its opening introduction. */
  introPending: boolean;
  /** Next future unlock, or null after the last day has unlocked. */
  nextUnlockAt: string | null;
  /** `revealed` is true once the day's message has been shown (available/opened days only). */
  days: { day: number; id: string; unlockAt: string; state: DrawerState; revealed: boolean }[];
};

/** The recipient's saved progress for one day, as confirmed by the server. */
export type DayProgress = {
  openedAt: string | null;
  revealedAt: string | null;
  activityStatus: ActivityStatus;
  /** Saved activity output (the final tree decoration), if any. */
  activityOutput?: TreeDecoration | null;
};

/** A day that is not available: only its number, unlock time, and state. */
export type LockedDay = {
  day: number;
  unlockAt: string;
  state: "locked" | "waiting";
};

/** An available (or already opened) day's content from GET /api/days/:day. */
export type AvailableDay = {
  day: number;
  id: string;
  calendarId: string;
  unlockAt: string;
  state: "available" | "opened";
  title: string | null;
  message: string;
  media: DayFrontmatter["media"] | null;
  game: DayFrontmatter["game"] | null;
  progress: DayProgress;
};

export type DayResponse = LockedDay | AvailableDay;

export const isAvailableDay = (d: DayResponse): d is AvailableDay => d.state === "available" || d.state === "opened";

/** POST /api/days/:day/progress — atomic and idempotent; never downgrades saved progress. */
export const PROGRESS_ACTIONS = ["open", "reveal", "skip", "complete"] as const;
export type ProgressAction = (typeof PROGRESS_ACTIONS)[number];
export const progressRequestSchema = z.union([
  z.strictObject({ action: z.enum(["open", "reveal", "skip"]) }),
  z.strictObject({ action: z.literal("complete"), output: treeDecorationSchema.optional() }),
]);
export type ProgressRequest = z.infer<typeof progressRequestSchema>;
export type ProgressResponse = DayProgress & { day: number };

/** POST /api/intro — the opening introduction finished or was skipped in this session. */
export type IntroResponse = { firstOpeningDoneAt: string };
