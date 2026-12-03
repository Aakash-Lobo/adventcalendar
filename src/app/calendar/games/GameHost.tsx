"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState, type ComponentType } from "react";
import { fillText, type UiText } from "@/lib/calendar-view";
import type { AvailableDay } from "@/lib/contracts/api";
import type { GameConfig, GameType, TreeDecoration } from "@/lib/contracts/games";
import styles from "./games.module.css";

/** What every game engine receives. Games have no timers, lives, or failure. */
export type GameProps<C extends GameConfig = GameConfig> = {
  config: C;
  day: number;
  text: UiText;
  reduced: boolean;
  /** Saved output from an earlier completion (the tree), for replays and other devices. */
  saved: TreeDecoration | null;
  /** Register the Hint action, or null when no hint applies right now. */
  setHint: (hint: (() => void) | null) => void;
  /** The activity is complete; `output` is saved with the completion. */
  onComplete: (output?: TreeDecoration) => void;
};

type AnyGame = ComponentType<GameProps<never>>;
const loading = () => <p className={styles.loadingGame} aria-hidden="true" data-testid="game-loading" />;

// Each engine is its own chunk, loaded only when its day is opened.
const ENGINES: Record<GameType, AnyGame> = {
  memory: dynamic(() => import("./Memory").then((m) => m.Memory), { loading }) as AnyGame,
  trivia: dynamic(() => import("./Trivia").then((m) => m.Trivia), { loading }) as AnyGame,
  word: dynamic(() => import("./WordPuzzle").then((m) => m.WordPuzzle), { loading }) as AnyGame,
  hidden: dynamic(() => import("./HiddenObjects").then((m) => m.HiddenObjects), { loading }) as AnyGame,
  picture: dynamic(() => import("./PicturePuzzle").then((m) => m.PicturePuzzle), { loading }) as AnyGame,
  tree: dynamic(() => import("./TreeDecorating").then((m) => m.TreeDecorating), { loading }) as AnyGame,
};

const INTRO: Record<GameType, keyof UiText> = {
  memory: "memoryIntro",
  trivia: "triviaIntro",
  word: "wordIntro",
  hidden: "hiddenIntro",
  picture: "pictureIntro",
  tree: "treeIntro",
};

type Props = {
  content: AvailableDay & { game: GameConfig };
  text: UiText;
  reduced: boolean;
  onComplete: (output?: TreeDecoration) => void;
  onSkip: () => void;
  onReadMessage: () => void;
};

/**
 * The shared frame for every activity inside the expanded drawer: the same
 * instructions line, Hint, Skip to message, completion note, and Play again.
 */
export function GameHost({ content, text, reduced, onComplete, onSkip, onReadMessage }: Props) {
  const game = content.game;
  const [round, setRound] = useState(0);
  const [done, setDone] = useState(false);
  const [hint, setHintState] = useState<(() => void) | null>(null);
  const [saved, setSaved] = useState<TreeDecoration | null>(content.progress.activityOutput ?? null);
  const readRef = useRef<HTMLButtonElement>(null);

  // Stable across the parent's re-renders, and fired once per round.
  const onCompleteRef = useRef(onComplete);
  const doneRef = useRef(false);
  useEffect(() => {
    onCompleteRef.current = onComplete;
  });
  const setHint = useCallback((h: (() => void) | null) => setHintState(() => h), []);
  const complete = useCallback((output?: TreeDecoration) => {
    if (doneRef.current) return;
    doneRef.current = true;
    setDone(true);
    setHintState(null);
    if (output) setSaved(output);
    onCompleteRef.current(output);
  }, []);
  useEffect(() => {
    if (done) readRef.current?.focus();
  }, [done]);

  const Engine = ENGINES[game.type];

  return (
    <section className={styles.game} data-game={game.type} data-done={done || undefined} data-testid="game">
      {game.title && <h3 className={styles.gameTitle}>{game.title}</h3>}
      <p className={styles.gameIntro}>{game.intro ?? text[INTRO[game.type]]}</p>

      <div className={styles.board} inert={done}>
        <Engine
          key={round}
          config={game as never}
          day={content.day}
          text={text}
          reduced={reduced}
          saved={saved}
          setHint={setHint}
          onComplete={complete}
        />
      </div>

      {done ? (
        <div className={styles.done} role="status" data-testid="game-done">
          <p className={styles.doneLine}>{text.gameDone}</p>
          <div className={styles.bar}>
            <button ref={readRef} type="button" className={styles.primary} onClick={onReadMessage}>
              {text.readMessage}
            </button>
            <button
              type="button"
              className={styles.secondary}
              onClick={() => {
                doneRef.current = false;
                setDone(false);
                setRound((r) => r + 1);
              }}
            >
              {text.replay}
            </button>
          </div>
        </div>
      ) : (
        <div className={styles.bar}>
          {hint && (
            <button type="button" className={styles.secondary} onClick={hint}>
              <svg viewBox="0 0 24 24" className={styles.icon} aria-hidden="true">
                <path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.7.5 1.1 1.3 1.1 2.2h5c0-.9.4-1.7 1.1-2.2A6 6 0 0 0 12 3z" />
              </svg>
              {text.hint}
            </button>
          )}
          {!(game.type === "trivia" && game.skippable === false) && (
            <button type="button" className={styles.secondary} onClick={onSkip}>
              {text.skipToMessage}
            </button>
          )}
        </div>
      )}
    </section>
  );
}

/** "3 of 4 pairs found", announced politely as the game progresses. */
export function GameProgress({ template, values }: { template: string; values: Record<string, string | number> }) {
  return (
    <p className={styles.progress} aria-live="polite" data-testid="game-progress">
      {fillText(template, values)}
    </p>
  );
}
