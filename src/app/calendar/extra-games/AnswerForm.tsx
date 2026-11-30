"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import shared from "../games/games.module.css";
import styles from "./answer-form.module.css";

type Props = {
  /** Shown above the box. */
  prompt: string;
  label: string;
  submit: string;
  notQuite: string;
  /** Returns whether the answer was right. */
  onAnswer: (value: string) => boolean;
  /** A clue behind a button, or shown from the start when `open`. */
  clue?: { label: string; text: string; open?: boolean };
  maxLength?: number;
  testId: string;
};

/** A typed-answer box shared by the escape room and the vault: no limits, a gentle shake when wrong, a free clue. */
export function AnswerForm({ prompt, label, submit, notQuite, onAnswer, clue, maxLength, testId }: Props) {
  const id = useId();
  const [value, setValue] = useState("");
  const [wrong, setWrong] = useState(0);
  const [clueShown, setClueShown] = useState(clue?.open ?? false);
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => inputRef.current?.focus({ preventScroll: true }), []);

  function send(e: FormEvent) {
    e.preventDefault();
    if (!value.trim()) return;
    if (!onAnswer(value)) {
      setWrong((w) => w + 1);
      inputRef.current?.select();
    }
  }

  return (
    <form className={styles.form} onSubmit={send} data-testid={testId}>
      <p className={styles.prompt}>{prompt}</p>
      <label htmlFor={id} className={styles.label}>
        {label}
      </label>
      <div key={wrong} className={styles.row} data-wrong={wrong > 0 || undefined}>
        <input
          ref={inputRef}
          id={id}
          className={styles.input}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          maxLength={maxLength}
          data-testid={`${testId}-input`}
        />
        <button type="submit" className={shared.primary} data-testid={`${testId}-submit`}>
          {submit}
        </button>
      </div>
      <p className={shared.feedback} aria-live="polite">
        {wrong > 0 ? notQuite : null}
      </p>
      {clue &&
        (clueShown ? (
          <p className={shared.hintText} data-testid={`${testId}-clue`}>
            {clue.text}
          </p>
        ) : (
          <button type="button" className={shared.secondary} onClick={() => setClueShown(true)}>
            {clue.label}
          </button>
        ))}
    </form>
  );
}
