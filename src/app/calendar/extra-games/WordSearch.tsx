"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { buildWordSearch, cellsBetween, matchWord, pickOne, seededRand, type WordSearch as Grid } from "@/lib/games/extra-logic-new";
import { GameProgress } from "../games/GameHost";
import type { ExtraGameProps } from "./ExtraGameHost";
import styles from "./word-search.module.css";

const WRONG = [
  "That's not a word. That's a sneeze.",
  "Nope. Unless you're inventing a language for us. (Are you?)",
  "Not on the list. Very creative, though.",
  "Those letters are just friends.",
  "Wrong line, right person.",
];

const FOUND = "Found it!";

/**
 * Word search: mark a word by dragging from its first letter to its last, or
 * tapping both. Words run in any of eight directions. A marked line that
 * isn't a word gets a funny line. When every word is found, the leftover
 * letters spell a secret.
 */
export function WordSearch({ config, text, reduced, setHint, mistake, onComplete }: ExtraGameProps<"word-search">) {
  const [grid] = useState<Grid>(() => {
    const words = config.words.map((w) => w.word);
    const options = { size: config.size, secret: config.secret };
    return buildWordSearch(words, options) ?? buildWordSearch(words, options, seededRand(1))!;
  });
  const { size, letters, placements } = grid;
  const [found, setFound] = useState<boolean[]>(() => placements.map(() => false));
  const [anchor, setAnchor] = useState<number | null>(null);
  const [drag, setDrag] = useState<{ from: number; to: number } | null>(null);
  const [cursor, setCursor] = useState(0);
  const [line, setLine] = useState<{ text: string; n: number } | null>(null);
  const [flash, setFlash] = useState<number | null>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const finished = found.every(Boolean);

  useEffect(() => {
    if (finished) return setHint(null);
    setHint(() => {
      const waiting = found.flatMap((f, i) => (f ? [] : [i]));
      setFlash(placements[pickOne(waiting)]!.cells[0]!);
    });
  }, [finished, found, placements, setHint]);
  useEffect(() => {
    if (flash === null) return;
    const id = setTimeout(() => setFlash(null), 1800);
    return () => clearTimeout(id);
  }, [flash]);
  useEffect(() => {
    if (!finished) return;
    const id = setTimeout(onComplete, reduced ? 800 : 2200);
    return () => clearTimeout(id);
  }, [finished, reduced, onComplete]);

  const say = (t: string) => setLine((l) => ({ text: t, n: (l?.n ?? 0) + 1 }));

  function mark(from: number, to: number) {
    const cells = cellsBetween(from, to, size);
    if (!cells || cells.length < 2) return;
    const index = matchWord(grid, cells);
    if (index < 0) {
      mistake(pickOne(WRONG));
      return;
    }
    if (found[index]) return;
    setFound((f) => f.map((x, i) => x || i === index));
    say(config.words[index]!.line ?? `${FOUND} ${placements[index]!.word}`);
  }

  const cellAt = (x: number, y: number) => {
    const el = document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-cell]");
    return el && boardRef.current?.contains(el) ? Number(el.dataset.cell) : null;
  };

  function down(e: PointerEvent) {
    const cell = cellAt(e.clientX, e.clientY);
    if (cell === null || finished) return;
    e.preventDefault();
    boardRef.current?.setPointerCapture?.(e.pointerId);
    setDrag({ from: cell, to: cell });
  }
  function move(e: PointerEvent) {
    if (!drag) return;
    const cell = cellAt(e.clientX, e.clientY);
    if (cell !== null && cell !== drag.to) setDrag({ ...drag, to: cell });
  }
  function up() {
    if (!drag) return;
    const { from, to } = drag;
    setDrag(null);
    if (from !== to) {
      setAnchor(null);
      mark(from, to);
    } else if (anchor === null) setAnchor(from);
    else if (anchor === from) setAnchor(null);
    else {
      mark(anchor, from);
      setAnchor(null);
    }
    setCursor(to);
  }

  function onKey(e: KeyboardEvent) {
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -size, ArrowDown: size }[e.key];
    if (step !== undefined) {
      e.preventDefault();
      const next = cursor + step;
      const sameRow = Math.abs(step) === 1 ? Math.floor(next / size) === Math.floor(cursor / size) : true;
      if (next >= 0 && next < size * size && sameRow) setCursor(next);
      return;
    }
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    if (anchor === null) setAnchor(cursor);
    else if (anchor === cursor) setAnchor(null);
    else {
      mark(anchor, cursor);
      setAnchor(null);
    }
  }

  const foundCells = new Set(placements.flatMap((p, i) => (found[i] ? p.cells : [])));
  const live = drag && drag.from !== drag.to ? new Set(cellsBetween(drag.from, drag.to, size) ?? []) : new Set<number>();
  const secret = new Set(grid.secretCells);

  return (
    <div className={styles.search} style={{ ["--size" as string]: size }}>
      <GameProgress template={text.searchProgress} values={{ found: found.filter(Boolean).length, total: placements.length }} />

      <div
        ref={boardRef}
        className={styles.grid}
        role="application"
        aria-label={text.searchGrid}
        tabIndex={0}
        onKeyDown={onKey}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={() => setDrag(null)}
        data-finished={finished || undefined}
        data-testid="search-grid"
      >
        {letters.map((ch, cell) => (
          <span
            key={cell}
            className={styles.cell}
            data-cell={cell}
            data-found={foundCells.has(cell) || undefined}
            data-live={live.has(cell) || undefined}
            data-anchor={anchor === cell || undefined}
            data-cursor={cursor === cell || undefined}
            data-flash={flash === cell || undefined}
            data-secret={(finished && secret.has(cell)) || undefined}
            style={secret.has(cell) ? { ["--k" as string]: grid.secretCells.indexOf(cell) } : undefined}
          >
            {ch}
          </span>
        ))}
      </div>

      <p className={styles.say} aria-live="polite" data-testid="search-line">
        <span key={line?.n}>{line?.text}</span>
      </p>
      <p className={styles.srOnly} aria-live="polite">
        {letters[cursor]} {anchor !== null ? `(${letters[anchor]} marked)` : ""}
      </p>

      <section aria-label={text.searchWords} className={styles.words}>
        <ul className={styles.list}>
          {placements.map((p, i) => (
            <li key={p.word} className={styles.word} data-found={found[i] || undefined} data-testid="search-word">
              {p.word}
            </li>
          ))}
        </ul>
      </section>

      {finished && config.secret && (
        <p className={styles.secret} data-testid="search-secret">
          <span className={styles.secretLabel}>{text.searchSecret}</span>
          <span className={styles.secretText}>{config.secret}</span>
        </p>
      )}
    </div>
  );
}
