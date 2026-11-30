"use client";

import { useState } from "react";
import type { DayGame } from "@/lib/contracts/games";
import { THEME_IDS, THEME_LABELS, type ThemeId } from "@/lib/contracts/theme";
import { MessageBody } from "@/app/calendar/MessageBody";
import styles from "./fixtures.module.css";

export type FixtureDaySummary = {
  day: number;
  id: string;
  status: "draft" | "ready";
  title: string | null;
  gameType: DayGame["type"] | null;
  hasPhoto: boolean;
  message: string;
};

type Props = { title: string; initialTheme: ThemeId; days: FixtureDaySummary[] };

export function FixtureViewer({ title, initialTheme, days }: Props) {
  const [theme, setTheme] = useState<ThemeId>(initialTheme);
  const [selected, setSelected] = useState<number>(1);
  const day = days.find((d) => d.day === selected);

  return (
    <main className={styles.page} data-theme={theme}>
      <p className={styles.banner}>Development fixture viewer — synthetic data only. Not available in production.</p>
      <h1 className={styles.title}>{title}</h1>

      <fieldset className={styles.themes}>
        <legend>Theme preview (visual only)</legend>
        {THEME_IDS.map((id) => (
          <label key={id} className={styles.themeOption}>
            <input type="radio" name="theme" value={id} checked={theme === id} onChange={() => setTheme(id)} />
            {THEME_LABELS[id]}
          </label>
        ))}
      </fieldset>

      <div className={styles.layout}>
        <div className={styles.cabinet} role="group" aria-label="Fixture days">
          {days.map((d) => (
            <button
              key={d.day}
              type="button"
              className={styles.drawer}
              data-status={d.status}
              aria-pressed={selected === d.day}
              onClick={() => setSelected(d.day)}
            >
              <span className={styles.number}>{d.day}</span>
              <span className={styles.tag}>{d.status === "draft" ? "draft" : (d.gameType ?? "message")}</span>
            </button>
          ))}
        </div>

        {day && (
          <article className={styles.content} aria-live="polite">
            <h2>
              Day {day.day}
              {day.title ? ` — ${day.title}` : ""}
            </h2>
            <dl className={styles.meta}>
              <dt>id</dt>
              <dd>{day.id}</dd>
              <dt>status</dt>
              <dd>{day.status}</dd>
              <dt>game</dt>
              <dd>{day.gameType ?? "none"}</dd>
              <dt>photo</dt>
              <dd>{day.hasPhoto ? "yes" : "no"}</dd>
            </dl>
            {day.message ? (
              <MessageBody source={day.message} />
            ) : (
              <p className={styles.empty}>(empty draft slot)</p>
            )}
          </article>
        )}
      </div>
    </main>
  );
}
