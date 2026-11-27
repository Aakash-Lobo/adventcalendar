"use client";

import { useEffect, useRef, useState } from "react";
import type { GameConfig } from "@/lib/contracts/games";
import { GameProgress, type GameProps } from "./GameHost";
import styles from "./games.module.css";

type Config = Extract<GameConfig, { type: "trivia" }>;

/** Trivia: three multiple-choice questions. Wrong answers just fade; try again freely. */
export function Trivia({ config, text, setHint, onComplete }: GameProps<Config>) {
  const [index, setIndex] = useState(0);
  const [tried, setTried] = useState<number[]>([]);
  const [right, setRight] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const nextRef = useRef<HTMLButtonElement>(null);
  const questionRef = useRef<HTMLParagraphElement>(null);
  const q = config.questions[index]!;
  const last = index === config.questions.length - 1;

  useEffect(() => {
    setHint(q.hint && !showHint && !right ? () => setShowHint(true) : null);
  }, [q.hint, showHint, right, setHint]);
  useEffect(() => {
    if (!right) return;
    if (!last) return nextRef.current?.focus();
    // The last right answer completes the activity once it has been seen.
    const id = setTimeout(() => onComplete(), 700);
    return () => clearTimeout(id);
  }, [right, last, onComplete]);

  function choose(i: number) {
    if (right || tried.includes(i)) return;
    if (i === q.answer) setRight(true);
    else setTried((t) => [...t, i]);
  }

  function next() {
    setIndex(index + 1);
    setTried([]);
    setRight(false);
    setShowHint(false);
    requestAnimationFrame(() => questionRef.current?.focus());
  }

  const feedback = right ? text.triviaCorrect : tried.length > 0 ? text.triviaWrong : "";

  return (
    <div className={styles.trivia}>
      <GameProgress template={text.triviaProgress} values={{ n: index + 1, total: config.questions.length }} />
      <p ref={questionRef} tabIndex={-1} className={styles.question} id={`q-${index}`}>
        {q.question}
      </p>
      <div className={styles.options} role="group" aria-labelledby={`q-${index}`} data-testid="trivia-options">
        {q.options.map((option, i) => {
          const state = right && i === q.answer ? "right" : tried.includes(i) ? "tried" : undefined;
          return (
            <button
              key={`${index}-${i}`}
              type="button"
              className={styles.option}
              data-state={state}
              data-answer={i === q.answer || undefined}
              aria-disabled={state === "tried" || (right && i !== q.answer) || undefined}
              onClick={() => choose(i)}
            >
              {option}
            </button>
          );
        })}
      </div>
      <p className={styles.feedback} role="status" data-tone={right ? "right" : "gentle"}>
        {feedback}
      </p>
      {showHint && q.hint && (
        <p className={styles.hintText} data-testid="hint-text">
          {q.hint}
        </p>
      )}
      {right && !last && (
        <button ref={nextRef} type="button" className={styles.primary} onClick={next}>
          {text.triviaNext}
        </button>
      )}
    </div>
  );
}
