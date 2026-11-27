"use client";

import { useEffect, useMemo, useState } from "react";
import type { GameConfig } from "@/lib/contracts/games";
import { correctPrefix, phraseWords, sameWords, shuffleAway } from "@/lib/games/logic";
import { useDrag } from "./drag";
import type { GameProps } from "./GameHost";
import styles from "./games.module.css";

type Config = Extract<GameConfig, { type: "word" }>;

/**
 * Word puzzle: build the phrase from shuffled words. Tap a word to add it
 * (tap again to send it back), or drag words into place and to reorder.
 */
export function WordPuzzle({ config, text, setHint, onComplete }: GameProps<Config>) {
  const words = useMemo(() => phraseWords(config.phrase), [config.phrase]);
  const [bankOrder] = useState(() =>
    shuffleAway(
      words.map((_, i) => i),
      (a) => sameWords(a.map((i) => words[i]!), words),
    ),
  );
  const [placed, setPlaced] = useState<number[]>([]);
  const [hintShown, setHintShown] = useState(false);

  const placedWords = placed.map((i) => words[i]!);
  const full = placed.length === words.length;
  const solved = full && sameWords(placedWords, words);

  useEffect(() => {
    if (!solved) return;
    const id = setTimeout(() => onComplete(), 650);
    return () => clearTimeout(id);
  }, [solved, onComplete]);

  // Hint: show the creator's clue, and put the next right word in place.
  useEffect(() => {
    if (solved) return setHint(null);
    setHint(() => {
      setHintShown(true);
      setPlaced((current) => {
        const k = correctPrefix(
          current.map((i) => words[i]!),
          words,
        );
        if (k >= words.length) return current;
        const want = words[k]!.toLocaleLowerCase();
        const keep = current.slice(0, k);
        const token = words.findIndex((w, i) => w.toLocaleLowerCase() === want && !keep.includes(i));
        return [...keep, token, ...current.slice(k).filter((i) => i !== token)];
      });
    });
  }, [solved, words, setHint]);

  const toggle = (i: number) =>
    setPlaced((p) => (p.includes(i) ? p.filter((x) => x !== i) : [...p, i]));

  const drag = useDrag<number>((i, target) => {
    const slot = target?.closest<HTMLElement>("[data-slot]");
    const zone = target?.closest<HTMLElement>("[data-zone]")?.dataset.zone;
    setPlaced((p) => {
      const without = p.filter((x) => x !== i);
      if (slot) {
        const before = Number(slot.dataset.slot);
        if (before === i) return p;
        const at = without.indexOf(before);
        return [...without.slice(0, at), i, ...without.slice(at)];
      }
      if (zone === "phrase") return [...without, i];
      if (zone === "bank") return without;
      return p;
    });
  });

  return (
    <div className={styles.word}>
      <p className={styles.zoneLabel} id="word-phrase">
        {text.wordPhrase}
      </p>
      <div
        className={styles.phrase}
        data-zone="phrase"
        data-solved={solved || undefined}
        role="group"
        aria-labelledby="word-phrase"
        data-testid="word-phrase"
      >
        {placed.length === 0 && <span className={styles.phraseEmpty}>{text.wordEmpty}</span>}
        {placed.map((i) => (
          <button key={i} type="button" className={styles.chip} data-slot={i} data-word={words[i]} onClick={() => toggle(i)} {...drag(i)}>
            {words[i]}
          </button>
        ))}
      </div>

      <p className={styles.feedback} role="status" data-tone={solved ? "right" : "gentle"}>
        {full && !solved ? text.wordAlmost : ""}
      </p>
      {hintShown && config.hint && (
        <p className={styles.hintText} data-testid="hint-text">
          {config.hint}
        </p>
      )}

      <p className={styles.zoneLabel} id="word-bank">
        {text.wordBank}
      </p>
      <div className={styles.bank} data-zone="bank" role="group" aria-labelledby="word-bank" data-testid="word-bank">
        {bankOrder
          .filter((i) => !placed.includes(i))
          .map((i) => (
            <button key={i} type="button" className={styles.chip} data-word={words[i]} onClick={() => toggle(i)} {...drag(i)}>
              {words[i]}
            </button>
          ))}
      </div>
    </div>
  );
}
