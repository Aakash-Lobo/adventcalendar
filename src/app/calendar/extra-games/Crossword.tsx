"use client";

import { useEffect, useMemo, useRef, useState, type ChangeEvent, type KeyboardEvent } from "react";
import { fillText } from "@/lib/calendar-view";
import { entryCells, layoutCrossword, sentenceParts, type Dir, type Entry } from "@/lib/games/extra-logic-more";
import { GameProgress } from "../games/GameHost";
import shared from "../games/games.module.css";
import type { ExtraGameProps } from "./ExtraGameHost";
import styles from "./crossword.module.css";

const key = (r: number, c: number) => `${r},${c}`;
/** The hidden input keeps one space so a phone's Backspace still has something to delete. */
const KEEP = " ";

type Cell = { row: number; col: number; answer: string; number?: number; entries: number[] };

/** Crossword: laid out automatically from the answers; solved words fill the sentence they make. */
export function Crossword({ config, text, setHint, onComplete }: ExtraGameProps<"crossword">) {
  const words = config.words;
  const grid = useMemo(() => layoutCrossword(words.map((w) => w.answer)), [words]);
  const entries = useMemo(() => grid?.entries ?? [], [grid]);
  const cells = useMemo(() => {
    const map = new Map<string, Cell>();
    for (const e of entries) {
      entryCells(e).forEach(([row, col], k) => {
        const cell = map.get(key(row, col)) ?? { row, col, answer: e.answer[k]!, entries: [] };
        cell.entries.push(e.index);
        if (k === 0) cell.number = e.number;
        map.set(key(row, col), cell);
      });
    }
    return map;
  }, [entries]);

  const [letters, setLetters] = useState<Record<string, string>>({});
  const [active, setActive] = useState(0); // the word being filled (index into words)
  const [cursor, setCursor] = useState<string | null>(null);
  const [wrong, setWrong] = useState<ReadonlySet<string>>(new Set());
  const inputRef = useRef<HTMLInputElement>(null);

  const solvedWord = (e: Entry) => entryCells(e).every(([r, c]) => letters[key(r, c)] === cells.get(key(r, c))?.answer);
  const solved = entries.map(solvedWord);
  const done = solved.filter(Boolean).length;
  const finished = entries.length > 0 && done === entries.length;

  useEffect(() => setHint(null), [setHint]);
  useEffect(() => {
    if (!finished) return;
    const id = setTimeout(onComplete, 900);
    return () => clearTimeout(id);
  }, [finished, onComplete]);

  if (!grid) return <p className={shared.feedback}>{text.crosswordIntro}</p>;

  const entry = entries[active];
  const activeCells = new Set(entry ? entryCells(entry).map(([r, c]) => key(r, c)) : []);
  const here = cursor ?? (entry ? key(entry.row, entry.col) : null);

  function focusInput() {
    inputRef.current?.focus({ preventScroll: true });
  }

  function select(index: number, at?: string) {
    const e = entries[index];
    if (!e) return;
    setActive(index);
    const own = entryCells(e).map(([r, c]) => key(r, c));
    setCursor(at && own.includes(at) ? at : own[0]!); // a clue starts at the beginning of its word
    focusInput();
  }

  function tapCell(k: string) {
    const cell = cells.get(k);
    if (!cell) return;
    if (k === here && cell.entries.length > 1) {
      // A second tap on the same square switches between its across and down words.
      return select(cell.entries.find((i) => i !== active) ?? active, k);
    }
    select(cell.entries.includes(active) ? active : cell.entries[0]!, k);
  }

  function step(by: number) {
    if (!entry || !here) return;
    const own = entryCells(entry).map(([r, c]) => key(r, c));
    const at = own.indexOf(here) + by;
    if (at >= 0 && at < own.length) setCursor(own[at]!);
  }

  function put(k: string, ch: string) {
    setLetters((l) => ({ ...l, [k]: ch }));
    setWrong((w) => {
      if (!w.has(k)) return w;
      const next = new Set(w);
      next.delete(k);
      return next;
    });
  }

  function type(ch: string) {
    if (!here) return;
    put(here, ch.toUpperCase());
    step(1);
  }

  function erase() {
    if (!here || !entry) return;
    if (letters[here]) return put(here, "");
    const own = entryCells(entry).map(([r, c]) => key(r, c));
    const prev = own[own.indexOf(here) - 1];
    if (prev) {
      put(prev, "");
      setCursor(prev);
    }
  }

  function onChange(e: ChangeEvent<HTMLInputElement>) {
    const v = e.target.value;
    if (v.length < KEEP.length) erase();
    else {
      const ch = v.replace(/[^A-Za-z]/g, "").slice(-1);
      if (ch) type(ch);
    }
  }

  /** Arrows move to the next square that way, turning to that word's direction. */
  function onKey(e: KeyboardEvent<HTMLInputElement>) {
    const move = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }[e.key];
    if (!move || !here) return;
    e.preventDefault();
    const [r, c] = here.split(",").map(Number) as [number, number];
    const dir: Dir = move[0] === 0 ? "across" : "down";
    for (let n = 1; n <= Math.max(grid!.rows, grid!.cols); n++) {
      const k = key(r + move[0]! * n, c + move[1]! * n);
      const cell = cells.get(k);
      if (!cell) continue;
      const turn = cell.entries.find((i) => entries[i]?.dir === dir) ?? cell.entries[0]!;
      setActive(turn);
      setCursor(k);
      return;
    }
  }

  function check() {
    setWrong(new Set([...cells.entries()].filter(([k, c]) => letters[k] && letters[k] !== c.answer).map(([k]) => k)));
    focusInput();
  }

  /** Fill one square: the first empty or wrong one in the current word, else anywhere. */
  function fillOne() {
    const order = [...(entry ? entryCells(entry).map(([r, c]) => key(r, c)) : []), ...cells.keys()];
    const k = order.find((k) => letters[k] !== cells.get(k)?.answer);
    if (k) put(k, cells.get(k)!.answer);
    focusInput();
  }

  const clue = (dir: Dir) =>
    entries
      .filter((e) => e.dir === dir)
      .sort((a, b) => a.number - b.number)
      .map((e) => (
        <li key={e.index}>
          <button
            type="button"
            className={styles.clue}
            data-active={e.index === active || undefined}
            data-solved={solved[e.index] || undefined}
            onClick={() => select(e.index)}
            data-testid="cross-clue"
          >
            <span className={styles.clueNumber}>{e.number}</span>
            <span>
              {words[e.index]!.clue} <span className={styles.len}>({e.answer.length})</span>
            </span>
          </button>
        </li>
      ));

  const parts = sentenceParts(config.sentence, words.length);
  const activeLabel = entry
    ? `${entry.number} ${entry.dir === "across" ? text.crossAcross : text.crossDown}: ${words[active]!.clue}`
    : "";

  return (
    <div className={styles.crossword}>
      <GameProgress template={text.crossProgress} values={{ done, total: entries.length }} />

      <p className={styles.current} aria-hidden="true">
        {activeLabel}
      </p>

      <div className={styles.boardWrap}>
        <div
          className={styles.board}
          style={{ ["--cols" as string]: grid.cols, ["--rows" as string]: grid.rows }}
          data-finished={finished || undefined}
          onPointerDown={(e) => e.preventDefault()} // keep focus (and the phone keyboard) in the input
        >
          {Array.from({ length: grid.rows * grid.cols }, (_, i) => {
            const r = Math.floor(i / grid.cols);
            const c = i % grid.cols;
            const k = key(r, c);
            const cell = cells.get(k);
            if (!cell) return <span key={k} className={styles.blank} />;
            return (
              <span
                key={k}
                className={styles.cell}
                data-active={activeCells.has(k) || undefined}
                data-cursor={k === here || undefined}
                data-wrong={wrong.has(k) || undefined}
                data-solved={cell.entries.some((e) => solved[e]) || undefined}
                data-cell={k}
                onClick={() => tapCell(k)}
                aria-hidden="true"
              >
                {cell.number && <span className={styles.number}>{cell.number}</span>}
                <span className={styles.letter}>{letters[k]}</span>
              </span>
            );
          })}
        </div>
        <input
          ref={inputRef}
          className={styles.input}
          value={KEEP}
          onChange={onChange}
          onKeyDown={onKey}
          aria-label={`${activeLabel}. ${fillText(text.crossCell, { row: Number(here?.split(",")[0] ?? 0) + 1, col: Number(here?.split(",")[1] ?? 0) + 1 })}`}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="characters"
          spellCheck={false}
          enterKeyHint="next"
          data-testid="cross-input"
        />
      </div>

      <div className={shared.bar}>
        <button type="button" className={shared.secondary} onClick={check} data-testid="cross-check">
          {text.crossCheck}
        </button>
        <button type="button" className={shared.secondary} onClick={fillOne} data-testid="cross-hint">
          {text.crossHint}
        </button>
      </div>

      <section className={styles.sentence} data-finished={finished || undefined} aria-label={text.crossSentence}>
        <p className={styles.sentenceLabel}>{text.crossSentence}</p>
        <p className={styles.sentenceText} aria-live="polite" data-testid="cross-sentence">
          {parts.map((p, i) =>
            "text" in p ? (
              <span key={i}>{p.text}</span>
            ) : (
              <span key={i} className={styles.slot} data-solved={solved[p.word] || undefined}>
                {solved[p.word] ? words[p.word]!.answer.toUpperCase() : "_".repeat(words[p.word]?.answer.length ?? 1)}
              </span>
            ),
          )}
        </p>
        {finished && config.afterword && <p className={styles.afterword}>{config.afterword}</p>}
      </section>

      <div className={styles.clues}>
        <section>
          <h4 className={styles.clueHead}>{text.crossAcross}</h4>
          <ol className={styles.clueList}>{clue("across")}</ol>
        </section>
        <section>
          <h4 className={styles.clueHead}>{text.crossDown}</h4>
          <ol className={styles.clueList}>{clue("down")}</ol>
        </section>
      </div>
    </div>
  );
}
