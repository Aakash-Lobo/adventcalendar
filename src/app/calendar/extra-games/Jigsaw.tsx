"use client";

import { useEffect, useState, type CSSProperties, type KeyboardEvent, type MouseEvent } from "react";
import { fillText } from "@/lib/calendar-view";
import {
  jigsawSolved,
  pieceCrop,
  piecesInPlace,
  placePiece,
  returnToTray,
  rotatePiece,
  scrambleJigsaw,
} from "@/lib/games/extra-logic";
import { useDrag } from "../games/drag";
import { GameProgress } from "../games/GameHost";
import shared from "../games/games.module.css";
import type { ExtraGameProps } from "./ExtraGameHost";
import styles from "./extra-games.module.css";

const unit = (n: number) => `calc(var(--piece) * ${+n.toFixed(4)})`;
// Hint shows the whole picture for a moment, then needs a rest before it can be used again.
const SHOW_MS = 3000;
const COOLDOWN_S = 15;

/** Jigsaw: move every piece of the photo into its space, the right way up. */
export function Jigsaw({ config, text, media, setHint, onComplete }: ExtraGameProps<"jigsaw">) {
  const { cols, rows } = config;
  const count = cols * rows;
  const [start] = useState(() => scrambleJigsaw(count, config.rotate));
  const [state, setState] = useState(start);
  // Quarter-turns made per piece, so every turn animates clockwise (never back 270°).
  const [turns, setTurns] = useState<number[]>(() => start.rot.map(() => 0));
  const [selected, setSelected] = useState<number | null>(null);
  const [showing, setShowing] = useState(false);
  const [wait, setWait] = useState(0);
  useEffect(() => {
    if (!showing) return;
    const id = setTimeout(() => setShowing(false), SHOW_MS);
    return () => clearTimeout(id);
  }, [showing]);
  useEffect(() => {
    if (wait <= 0) return;
    const id = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(id);
  }, [wait]);
  const [aspect, setAspect] = useState(cols / rows);
  const url = media(config.photo.file);

  // Crop the photo by its real shape once it has loaded.
  useEffect(() => {
    if (!url) return;
    const img = new Image();
    img.onload = () => img.naturalHeight && setAspect(img.naturalWidth / img.naturalHeight);
    img.src = url;
  }, [url]);

  const finished = jigsawSolved(state);
  useEffect(() => {
    if (!finished) return;
    const id = setTimeout(onComplete, 700);
    return () => clearTimeout(id);
  }, [finished, onComplete]);

  // The jigsaw has its own Hint button beside the board, so the frame's one is not shown.
  useEffect(() => setHint(null), [setHint]);

  function hint() {
    setShowing(true);
    setWait(COOLDOWN_S);
  }

  const place = (piece: number, slot: number) => setState((s) => placePiece(s, piece, slot));
  const drag = useDrag<number>((piece, target) => {
    const slot = target?.closest<HTMLElement>("[data-slot]");
    if (slot) place(piece, Number(slot.dataset.slot));
    else if (target?.closest("[data-tray]")) setState((s) => returnToTray(s, piece));
    setSelected(null);
  });

  /** Tap a piece to pick it up, tap it again to turn it, tap a space (or another board piece) to put it there. */
  function clickPiece(piece: number) {
    if (selected === null) return setSelected(piece);
    if (selected === piece) return rotate(piece);
    const slot = state.slots.indexOf(piece);
    if (slot === -1) return setSelected(piece);
    place(selected, slot);
    setSelected(null);
  }

  function clickSlot(slot: number) {
    if (selected === null) return;
    place(selected, slot);
    setSelected(null);
  }

  function clickTray(e: MouseEvent) {
    if (e.target !== e.currentTarget || selected === null) return;
    setState((s) => returnToTray(s, selected));
    setSelected(null);
  }

  function rotate(piece: number) {
    setState((s) => rotatePiece(s, piece));
    setTurns((t) => t.map((n, i) => (i === piece ? n + 1 : n)));
  }

  function pieceKey(e: KeyboardEvent, piece: number) {
    if (e.key === "Escape") return setSelected(null);
    if (e.key !== "r" && e.key !== "R") return;
    e.preventDefault();
    rotate(piece);
  }

  const background = (piece: number): CSSProperties => {
    const c = pieceCrop(piece, cols, rows, aspect);
    return {
      backgroundImage: url ? `url("${url}")` : undefined,
      backgroundSize: `${unit(c.w)} ${unit(c.h)}`,
      backgroundPosition: `${unit(-c.x)} ${unit(-c.y)}`,
    };
  };

  function renderPiece(piece: number) {
    const rot = state.rot[piece] ?? 0;
    return (
      <button
        key={piece}
        type="button"
        className={styles.piece}
        data-piece={piece}
        data-rotation={rot}
        data-selected={selected === piece || undefined}
        aria-pressed={selected === piece}
        aria-label={`${fillText(text.jigsawPiece, { n: piece + 1 })}${rot ? `, ${fillText(text.jigsawTurned, { deg: rot * 90 })}` : ""}`}
        {...drag(piece)}
        onClick={() => clickPiece(piece)}
        onKeyDown={(e) => pieceKey(e, piece)}
        onContextMenu={(e) => {
          e.preventDefault();
          rotate(piece);
        }}
      >
        <span
          className={styles.pieceFace}
          style={{ ...background(piece), rotate: `${((start.rot[piece] ?? 0) + (turns[piece] ?? 0)) * 90}deg` }}
        />
      </button>
    );
  }

  const crop = pieceCrop(0, cols, rows, aspect);

  return (
    <div className={styles.jigsaw}>
      <div className={styles.jigsawInner} style={{ ["--cols" as string]: cols, ["--rows" as string]: rows }}>
        <GameProgress template={text.jigsawProgress} values={{ placed: piecesInPlace(state), total: count }} />
        <p className={styles.howTo}>{text.jigsawHowTo}</p>

        <div className={styles.board} data-testid="jigsaw-board" role="group" aria-label={config.photo.alt}>
          <span
            className={styles.ghost}
            data-on={showing || undefined}
            aria-hidden="true"
            style={{
              backgroundImage: url ? `url("${url}")` : undefined,
              backgroundSize: `${unit(crop.w)} ${unit(crop.h)}`,
              backgroundPosition: `${unit(-crop.x)} ${unit(-crop.y)}`,
            }}
          />
          {state.slots.map((piece, slot) => (
            <div key={slot} className={styles.slot} data-slot={slot}>
              {piece === null ? (
                <button
                  type="button"
                  className={styles.emptySlot}
                  aria-label={`${fillText(text.jigsawSlot, { row: Math.floor(slot / cols) + 1, col: (slot % cols) + 1 })}, ${text.jigsawEmpty}`}
                  onClick={() => clickSlot(slot)}
                />
              ) : (
                renderPiece(piece)
              )}
            </div>
          ))}
        </div>

        <div className={shared.bar}>
          <button type="button" className={shared.secondary} onClick={hint} disabled={finished || wait > 0} data-testid="jigsaw-hint">
            <svg viewBox="0 0 24 24" className={shared.icon} aria-hidden="true">
              <path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.7.5 1.1 1.3 1.1 2.2h5c0-.9.4-1.7 1.1-2.2A6 6 0 0 0 12 3z" />
            </svg>
            {wait > 0 ? fillText(text.jigsawHintWait, { s: wait }) : text.hint}
          </button>
        </div>

        <div className={styles.tray} data-tray="" data-testid="jigsaw-tray" role="group" aria-label={text.jigsawTray} onClick={clickTray}>
          {state.tray.map((piece) => (
            renderPiece(piece)
          ))}
        </div>
      </div>
    </div>
  );
}
