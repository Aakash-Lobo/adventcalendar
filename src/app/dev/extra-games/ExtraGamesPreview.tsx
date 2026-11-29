"use client";

import { useCallback, useState, useSyncExternalStore } from "react";
import { EXTRA_TEXT, type ExtraGameConfig } from "@/lib/contracts/extra-games";
import { THEME_IDS, THEME_LABELS, type ThemeId } from "@/lib/contracts/theme";
import { ExtraGameHost } from "../../calendar/extra-games/ExtraGameHost";
import { useReducedMotion } from "../../scene/hooks";
import shared from "../../calendar/games/games.module.css";
import styles from "./preview.module.css";

type Source = "private" | "fixtures";
type Game = { id: string; source: Source; config: ExtraGameConfig };

type Props = {
  games: Game[];
  issues: string[];
  dirs: string[];
  initialGame: string | null;
  initialTheme: ThemeId;
  initialReduced: boolean;
};

const noSubscribe = () => () => {};
const MEDIA: Record<Source, (file: string) => string> = {
  private: (file) => `/dev/extra-games/media/private/${file.split("/").map(encodeURIComponent).join("/")}`,
  fixtures: (file) => `/dev/extra-games/media/fixtures/${file.split("/").map(encodeURIComponent).join("/")}`,
};

/** Play each extra game in a stand-in for the expanded drawer, in any theme. */
export function ExtraGamesPreview({ games, issues, dirs, initialGame, initialTheme, initialReduced }: Props) {
  const [gameId, setGameId] = useState(initialGame);
  const [theme, setTheme] = useState<ThemeId>(initialTheme);
  const [forceReduced, setForceReduced] = useState(initialReduced);
  const [phone, setPhone] = useState(false);
  const [showMessage, setShowMessage] = useState(false);
  const [mount, setMount] = useState(0);
  const [log, setLog] = useState<string[]>([]);
  const systemReduced = useReducedMotion();
  // Games shuffle on mount, so they render in the browser only (as inside the calendar's drawer).
  const mounted = useSyncExternalStore(noSubscribe, () => true, () => false);
  const reduced = systemReduced || forceReduced;

  const game = games.find((g) => g.id === gameId) ?? null;
  const record = useCallback((what: string) => setLog((l) => [`${what} · ${new Date().toLocaleTimeString()}`, ...l].slice(0, 12)), []);

  function choose(id: string) {
    setGameId(id);
    setShowMessage(false);
    setMount((m) => m + 1);
  }

  return (
    <main className={styles.page}>
      <header className={styles.toolbar}>
        <h1 className={styles.heading}>Extra games preview</h1>
        <p className={styles.source} data-testid="preview-source">
          Reading{" "}
          {dirs.map((dir, i) => (
            <span key={dir}>
              {i > 0 && " and "}
              <code>{dir}</code>
            </span>
          ))}{" "}
          — edit a .yaml file and refresh. Games marked “yours” come from content/private.
        </p>
        <nav className={styles.tabs} aria-label="Games">
          {games.map((g) => (
            <button
              key={g.id}
              type="button"
              className={styles.tab}
              aria-pressed={g.id === gameId}
              onClick={() => choose(g.id)}
              data-testid={g.source === "private" ? `tab-yours-${g.config.type}` : `tab-${g.config.type}`}
            >
              {g.config.type}
              {g.source === "private" && " · yours"}
            </button>
          ))}
        </nav>
        <div className={styles.controls}>
          <label>
            Theme{" "}
            <select value={theme} onChange={(e) => setTheme(e.target.value as ThemeId)} data-testid="preview-theme">
              {THEME_IDS.map((t) => (
                <option key={t} value={t}>
                  {THEME_LABELS[t]}
                </option>
              ))}
            </select>
          </label>
          <label>
            <input type="checkbox" checked={forceReduced} onChange={(e) => setForceReduced(e.target.checked)} /> Reduced motion
          </label>
          <label>
            <input type="checkbox" checked={phone} onChange={(e) => setPhone(e.target.checked)} /> Phone width
          </label>
          <button type="button" className={styles.restart} onClick={() => choose(gameId ?? "")} disabled={!game}>
            Restart game
          </button>
        </div>
        {issues.length > 0 && (
          <ul className={styles.issues} data-testid="preview-issues">
            {issues.map((issue, i) => (
              <li key={i}>{issue}</li>
            ))}
          </ul>
        )}
      </header>

      <div data-theme={theme} className={styles.stage} data-phone={phone || undefined}>
        <div className={styles.frame}>
          <div className={styles.surface}>
            {!mounted ? null : !game ? (
              <p>No valid games to show.</p>
            ) : showMessage ? (
              <div className={styles.message} data-testid="preview-message">
                <p>[Preview] The day&apos;s message would appear here.</p>
                <div className={shared.bar}>
                  <button type="button" className={shared.secondary} onClick={() => choose(game.id)}>
                    Back to the game
                  </button>
                </div>
              </div>
            ) : (
              <ExtraGameHost
                key={`${game.id}-${mount}`}
                config={game.config}
                reduced={reduced}
                media={MEDIA[game.source]}
                onComplete={() => record(`completed ${game.config.type}`)}
                onSkip={() => {
                  record(`skipped ${game.config.type}`);
                  setShowMessage(true);
                }}
                onReadMessage={() => {
                  record(`${EXTRA_TEXT.readMessage.toLowerCase()} ${game.config.type}`);
                  setShowMessage(true);
                }}
              />
            )}
          </div>
        </div>
      </div>

      <section className={styles.log} aria-label="Events">
        <h2>Events</h2>
        <ol data-testid="preview-log">
          {log.map((entry, i) => (
            <li key={i}>{entry}</li>
          ))}
        </ol>
      </section>
    </main>
  );
}
