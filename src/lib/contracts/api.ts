import type { CalendarSettings, DayFrontmatter } from "./calendar";
import type { DrawerState } from "./progress";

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
  firstOpeningDoneAt: string | null;
  /** Next future unlock, or null after the last day has unlocked. */
  nextUnlockAt: string | null;
  days: { day: number; id: string; unlockAt: string; state: DrawerState }[];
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
};

export type DayResponse = LockedDay | AvailableDay;

export const isAvailableDay = (d: DayResponse): d is AvailableDay => d.state === "available" || d.state === "opened";
