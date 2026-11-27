"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import {
  countdownLine,
  DRAWER_ORDER,
  fillText,
  openableToday,
  openedCount,
  uiText,
  type UiText,
} from "@/lib/calendar-view";
import { isAvailableDay, type CalendarStatus, type ProgressAction, type ProgressResponse } from "@/lib/contracts/api";
import type { DrawerState } from "@/lib/contracts/progress";
import { fetchDay, fetchStatus, finishIntro, saveProgress } from "./api-client";
import { DayStage, type Stage } from "./DayStage";
import { SignOutButtons } from "./SignOutButtons";
import styles from "./calendar.module.css";

/** Polling while visible: 8 s so another device's change appears within 10 s (PLAN.md section 3). */
const POLL_MS = 8_000;
const INTRO_MS = { first: 2400, returning: 800, reduced: 200 } as const;
const MAX_TIMEOUT = 2 ** 31 - 1;

type Connection = "ok" | "offline" | "expired";
type PendingSave = { day: number; action: ProgressAction };
type IntroVariant = "first" | "returning";

const STATE_TEXT: Record<DrawerState, keyof UiText> = {
  locked: "stateLocked",
  waiting: "stateWaiting",
  available: "stateAvailable",
  opened: "stateOpened",
};

/**
 * Phase 3 functional calendar: server-decided drawer states, one complete
 * daily flow, synchronized progress, and the per-session introduction state.
 * Phase 4 replaces the presentation with the finished cabinet scene.
 */
export function CalendarApp({ initialStatus }: { initialStatus: CalendarStatus }) {
  const [status, setStatus] = useState(initialStatus);
  const [now, setNow] = useState(() => Date.parse(initialStatus.serverNow));
  const [connection, setConnection] = useState<Connection>("ok");
  const [pending, setPending] = useState<PendingSave[]>([]);
  const [stage, setStage] = useState<Stage | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [intro, setIntro] = useState<IntroVariant | null>(() =>
    initialStatus.introPending ? (initialStatus.firstOpeningDoneAt ? "returning" : "first") : null,
  );

  const text = uiText(status.calendar.settings.text);
  const tz = status.calendar.timezone;

  // Server time = device time + offset measured when each status arrived.
  const offsetRef = useRef(0);
  const seqRef = useRef(0);
  const appliedSeqRef = useRef(0);
  // Bumped whenever the server confirms a progress write; status responses
  // requested before that are stale and must not overwrite it.
  const epochRef = useRef(0);
  const drawerRefs = useRef(new Map<number, HTMLButtonElement>());

  const refresh = useCallback(async () => {
    for (let attempt = 0; attempt < 3; attempt++) {
      const seq = ++seqRef.current;
      const epoch = epochRef.current;
      const result = await fetchStatus();
      if (result.kind === "unauthorized") return setConnection("expired");
      if (result.kind !== "ok") return setConnection((c) => (c === "expired" ? c : "offline"));
      if (seq < appliedSeqRef.current) return; // a newer response was already applied
      if (epoch !== epochRef.current) continue; // a write was confirmed meanwhile: refetch
      appliedSeqRef.current = seq;
      offsetRef.current = Date.parse(result.data.serverNow) - Date.now();
      setStatus(result.data);
      setConnection("ok");
      return;
    }
  }, []);

  // Clock: tick once a second from server time.
  useEffect(() => {
    offsetRef.current = Date.parse(initialStatus.serverNow) - Date.now();
    const id = setInterval(() => setNow(Date.now() + offsetRef.current), 1000);
    return () => clearInterval(id);
  }, [initialStatus.serverNow]);

  // Synchronization: every 10 s while visible, and on focus, return, or reconnection.
  useEffect(() => {
    if (connection === "expired") return;
    const ifVisible = () => {
      if (document.visibilityState === "visible") void refresh();
    };
    const id = setInterval(ifVisible, POLL_MS);
    window.addEventListener("focus", ifVisible);
    window.addEventListener("online", ifVisible);
    document.addEventListener("visibilitychange", ifVisible);
    return () => {
      clearInterval(id);
      window.removeEventListener("focus", ifVisible);
      window.removeEventListener("online", ifVisible);
      document.removeEventListener("visibilitychange", ifVisible);
    };
  }, [connection, refresh]);

  // Midnight: ask the server again just after the next unlock time.
  useEffect(() => {
    if (!status.nextUnlockAt || connection === "expired") return;
    const delay = Date.parse(status.nextUnlockAt) - (Date.now() + offsetRef.current) + 500;
    const id = setTimeout(() => void refresh(), Math.min(Math.max(delay, 0), MAX_TIMEOUT));
    return () => clearTimeout(id);
  }, [status.nextUnlockAt, connection, refresh]);

  /** Apply a write the server confirmed. Never applied optimistically. */
  const applyProgress = useCallback((p: ProgressResponse) => {
    epochRef.current++;
    setStatus((s) => ({
      ...s,
      days: s.days.map((d) =>
        d.day === p.day && p.openedAt ? { ...d, state: "opened", revealed: d.revealed || p.revealedAt !== null } : d,
      ),
    }));
  }, []);

  const save = useCallback(
    async (day: number, action: ProgressAction): Promise<boolean> => {
      const same = (p: PendingSave) => p.day === day && p.action === action;
      const result = await saveProgress(day, action);
      if (result.kind === "ok") {
        applyProgress(result.data);
        setPending((list) => list.filter((p) => !same(p)));
        return true;
      }
      if (result.kind === "unauthorized") {
        setConnection("expired");
      } else if (result.kind === "unavailable") {
        // The day is no longer available (e.g. unpublished): nothing to retry.
        setPending((list) => list.filter((p) => !same(p)));
        void refresh();
      } else {
        setPending((list) => (list.some(same) ? list : [...list, { day, action }]));
      }
      return false;
    },
    [applyProgress, refresh],
  );

  const retryPending = useCallback(async () => {
    // Idempotent on the server, so re-sending in order is always safe.
    for (const p of pending) await save(p.day, p.action);
  }, [pending, save]);

  // Retry unsaved progress as soon as the connection returns.
  useEffect(() => {
    if (pending.length === 0) return;
    const onOnline = () => void retryPending();
    window.addEventListener("online", onOnline);
    return () => window.removeEventListener("online", onOnline);
  }, [pending, retryPending]);

  // Introduction: runs once per login session; Phase 4 replaces it with the cabinet opening.
  const endIntro = useCallback(() => {
    setIntro(null);
    void finishIntro();
  }, []);
  useEffect(() => {
    if (!intro) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const id = setTimeout(endIntro, reduced ? INTRO_MS.reduced : INTRO_MS[intro]);
    return () => clearTimeout(id);
  }, [intro, endIntro]);

  const loadDay = useCallback(
    async (day: number) => {
      setStage({ day, phase: "loading" });
      const result = await fetchDay(day);
      if (result.kind === "unauthorized") {
        setConnection("expired");
        return setStage(null);
      }
      if (result.kind === "unavailable") {
        setStage(null);
        void refresh();
        return;
      }
      if (result.kind === "error") return setStage({ day, phase: "error" });
      const content = result.data;
      if (!isAvailableDay(content)) return setStage(null);

      const showActivity = content.game !== null && content.progress.revealedAt === null;
      setStage({ day, phase: showActivity ? "activity" : "message", content });
      // A failed save stays queued (and visible) for retry; both are idempotent.
      await save(day, "open");
      if (!showActivity) await save(day, "reveal");
    },
    [refresh, save],
  );

  const skipToMessage = useCallback(async () => {
    if (stage?.phase !== "activity") return;
    const { day, content } = stage;
    setStage({ day, phase: "message", content });
    await save(day, "skip");
    await save(day, "reveal");
  }, [stage, save]);

  function selectDay(day: number) {
    const entry = status.days.find((d) => d.day === day);
    if (!entry) return;
    if (entry.state === "locked") {
      const date = new Intl.DateTimeFormat(status.calendar.settings.language, { timeZone: tz, dateStyle: "long" })
        .format(new Date(entry.unlockAt));
      return setNote(fillText(text.lockedDay, { day, date }));
    }
    if (entry.state === "waiting") return setNote(text.waitForGift);
    setNote(null);
    void loadDay(day);
  }

  function closeStage() {
    const day = stage?.day;
    setStage(null);
    if (day !== undefined) drawerRefs.current.get(day)?.focus({ preventScroll: true });
  }

  const today = openableToday(status, now);
  const todayDisplay = new Intl.DateTimeFormat(status.calendar.settings.language, {
    timeZone: tz,
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(now));

  const saveBanner =
    pending.length > 0 ? (
      <div className={styles.banner} role="alert" data-testid="save-error">
        <span>{text.notSaved}</span>
        <button type="button" className={styles.button} onClick={() => void retryPending()}>
          {text.retry}
        </button>
      </div>
    ) : null;

  return (
    <div className={styles.app} data-theme={status.calendar.settings.appearance.theme}>
      <main className={styles.main} inert={intro !== null}>
        <header className={styles.status}>
          <h1 className={styles.title}>{status.calendar.settings.title}</h1>
          <p>{todayDisplay}</p>
          <p data-testid="opened-count">
            {fillText(text.openedProgress, { opened: openedCount(status.days), total: status.days.length })}
          </p>
          <p data-testid="countdown">{countdownLine(status, now, text)}</p>
          {today !== null && (
            <button type="button" className={styles.primary} onClick={() => selectDay(today)}>
              {text.openToday}
            </button>
          )}
        </header>

        {connection === "expired" && (
          <div className={styles.banner} role="alert" data-testid="session-expired">
            <span>{text.sessionExpired}</span>
            <Link className={styles.button} href="/">
              {text.signInAgain}
            </Link>
          </div>
        )}
        {connection === "offline" && (
          <p className={styles.banner} role="status" data-testid="offline">
            {text.connectionLost}
          </p>
        )}
        {stage === null && saveBanner}

        {status.days.length === 0 ? (
          <p>{text.noDays}</p>
        ) : (
          <div className={styles.grid} role="group" aria-label={status.calendar.settings.title}>
            {DRAWER_ORDER.map((n) => {
              const d = status.days.find((x) => x.day === n);
              if (!d) return <span key={n} className={styles.slot} aria-hidden="true" />;
              return (
                <button
                  key={n}
                  type="button"
                  ref={(el) => {
                    if (el) drawerRefs.current.set(n, el);
                    else drawerRefs.current.delete(n);
                  }}
                  className={styles.drawer}
                  data-day={n}
                  data-state={d.state}
                  data-revealed={d.revealed || undefined}
                  data-today={n === today || undefined}
                  onClick={() => selectDay(n)}
                >
                  <span className={styles.number}>{n}</span>
                  <span className={styles.visuallyHidden}>
                    {`${fillText(text.dayLabel, { day: n })}, ${text[STATE_TEXT[d.state]]}`}
                  </span>
                  {d.state === "opened" && (
                    <span className={styles.seal} aria-hidden="true">
                      ♥
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        <p className={styles.note} role="status" data-testid="note">
          {note}
        </p>
        <SignOutButtons text={text} />
      </main>

      {stage && (
        <DayStage
          stage={stage}
          text={text}
          banner={saveBanner}
          onClose={closeStage}
          onRetryLoad={() => void loadDay(stage.day)}
          onSkipToMessage={() => void skipToMessage()}
        />
      )}

      {intro && (
        <div
          className={styles.intro}
          data-intro={intro}
          style={{ "--intro-ms": `${INTRO_MS[intro]}ms` } as CSSProperties}
        >
          <span className={styles.introPanel} data-side="left" />
          <span className={styles.introPanel} data-side="right" />
          <button type="button" className={styles.skip} onClick={endIntro}>
            {text.skipIntro}
          </button>
        </div>
      )}
    </div>
  );
}
