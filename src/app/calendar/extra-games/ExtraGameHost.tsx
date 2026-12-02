"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState, type ComponentType } from "react";
import {
  extraText,
  type ExtraConfigOf,
  type ExtraGameConfig,
  type ExtraGameType,
  type ExtraText,
  type ExtraTextKey,
} from "@/lib/contracts/extra-games";
import shared from "../games/games.module.css";

/**
 * What every extra-game engine receives. Mirrors the original GameProps so the
 * engines can later be registered with GameHost; no timers, lives, or failure.
 */
export type ExtraGameProps<T extends ExtraGameType> = {
  config: ExtraConfigOf<T>;
  text: ExtraText;
  reduced: boolean;
  /** A playable URL for a media file named in the config (null while loading). */
  media: (file: string) => string | null;
  /** Register the Hint action, or null when no hint applies right now. */
  setHint: (hint: (() => void) | null) => void;
  onComplete: () => void;
};

type AnyEngine = ComponentType<ExtraGameProps<ExtraGameType>>;
const loading = () => <p className={shared.loadingGame} aria-hidden="true" data-testid="game-loading" />;

// Each engine is its own chunk, loaded only when it is shown.
const ENGINES: Record<ExtraGameType, AnyEngine> = {
  "loves-me": dynamic(() => import("./LovesMe").then((m) => m.LovesMe as AnyEngine), { loading }),
  "photo-memory": dynamic(() => import("./PhotoMemory").then((m) => m.PhotoMemory as AnyEngine), { loading }),
  jigsaw: dynamic(() => import("./Jigsaw").then((m) => m.Jigsaw as AnyEngine), { loading }),
  "love-calculator": dynamic(() => import("./LoveCalculator").then((m) => m.LoveCalculator as AnyEngine), { loading }),
  letter: dynamic(() => import("./Letter").then((m) => m.Letter as AnyEngine), { loading }),
  cassette: dynamic(() => import("./Cassette").then((m) => m.Cassette as AnyEngine), { loading }),
  "spin-wheel": dynamic(() => import("./SpinWheel").then((m) => m.SpinWheel as AnyEngine), { loading }),
  "love-quiz": dynamic(() => import("./LoveQuiz").then((m) => m.LoveQuiz as AnyEngine), { loading }),
  newspaper: dynamic(() => import("./Newspaper").then((m) => m.Newspaper as AnyEngine), { loading }),
  "escape-room": dynamic(() => import("./EscapeRoom").then((m) => m.EscapeRoom as AnyEngine), { loading }),
  tarot: dynamic(() => import("./Tarot").then((m) => m.Tarot as AnyEngine), { loading }),
  bouquet: dynamic(() => import("./Bouquet").then((m) => m.Bouquet as AnyEngine), { loading }),
  crossword: dynamic(() => import("./Crossword").then((m) => m.Crossword as AnyEngine), { loading }),
  "fortune-cookies": dynamic(() => import("./FortuneCookies").then((m) => m.FortuneCookies as AnyEngine), { loading }),
  "whack-a-mole": dynamic(() => import("./WhackAMole").then((m) => m.WhackAMole as AnyEngine), { loading }),
  "password-vault": dynamic(() => import("./PasswordVault").then((m) => m.PasswordVault as AnyEngine), { loading }),
};

const INTRO: Record<ExtraGameType, ExtraTextKey> = {
  "loves-me": "lovesMeIntro",
  "photo-memory": "photoMemoryIntro",
  jigsaw: "jigsawIntro",
  "love-calculator": "loveCalculatorIntro",
  letter: "letterIntro",
  cassette: "cassetteIntro",
  "spin-wheel": "spinWheelIntro",
  "love-quiz": "loveQuizIntro",
  newspaper: "newspaperIntro",
  "escape-room": "escapeRoomIntro",
  tarot: "tarotIntro",
  bouquet: "bouquetIntro",
  crossword: "crosswordIntro",
  "fortune-cookies": "fortuneIntro",
  "whack-a-mole": "whackIntro",
  "password-vault": "vaultIntro",
};

/** Keepsakes stay usable once done: the letter can be folded back and re-read, the tape replayed, the paper, flowers and grid re-read. */
const STAYS_USABLE: ReadonlySet<ExtraGameType> = new Set(["letter", "cassette", "newspaper", "bouquet", "crossword"]);

type Props = {
  config: ExtraGameConfig;
  reduced: boolean;
  media: (file: string) => string | null;
  onComplete: () => void;
  onSkip: () => void;
  onReadMessage: () => void;
};

/** The same frame as the original games: instructions, Hint, Skip to message, done note, Play again. */
export function ExtraGameHost({ config, reduced, media, onComplete, onSkip, onReadMessage }: Props) {
  const text = extraText(config.text);
  const [round, setRound] = useState(0);
  const [done, setDone] = useState(false);
  const [hint, setHintState] = useState<(() => void) | null>(null);
  const readRef = useRef<HTMLButtonElement>(null);

  // Stable across the parent's re-renders, and fired once per round.
  const onCompleteRef = useRef(onComplete);
  const doneRef = useRef(false);
  useEffect(() => {
    onCompleteRef.current = onComplete;
  });
  const setHint = useCallback((h: (() => void) | null) => setHintState(() => h), []);
  const complete = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    setDone(true);
    setHintState(null);
    onCompleteRef.current();
  }, []);
  useEffect(() => {
    if (done) readRef.current?.focus({ preventScroll: true });
  }, [done]);

  const Engine = ENGINES[config.type];

  return (
    <section
      className={shared.game}
      data-game={config.type}
      data-done={done || undefined}
      data-reduced={reduced || undefined}
      data-testid="extra-game"
    >
      {config.title && <h3 className={shared.gameTitle}>{config.title}</h3>}
      {(config.intro ?? text[INTRO[config.type]]) && <p className={shared.gameIntro}>{config.intro ?? text[INTRO[config.type]]}</p>}

      <div className={shared.board} inert={done && !STAYS_USABLE.has(config.type)}>
        <Engine
          key={round}
          config={config}
          text={text}
          reduced={reduced}
          media={media}
          setHint={setHint}
          onComplete={complete}
        />
      </div>

      {done ? (
        <div className={shared.done} role="status" data-testid="extra-game-done">
          <p className={shared.doneLine}>{text.gameDone}</p>
          <div className={shared.bar}>
            <button ref={readRef} type="button" className={shared.primary} onClick={onReadMessage}>
              {text.readMessage}
            </button>
            <button
              type="button"
              className={shared.secondary}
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
        <div className={shared.bar}>
          {hint && (
            <button type="button" className={shared.secondary} onClick={hint}>
              <svg viewBox="0 0 24 24" className={shared.icon} aria-hidden="true">
                <path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.7.5 1.1 1.3 1.1 2.2h5c0-.9.4-1.7 1.1-2.2A6 6 0 0 0 12 3z" />
              </svg>
              {text.hint}
            </button>
          )}
          <button type="button" className={shared.secondary} onClick={onSkip}>
            {text.skipToMessage}
          </button>
        </div>
      )}
    </section>
  );
}
