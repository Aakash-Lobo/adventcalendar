"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { fillText } from "@/lib/calendar-view";
import { ROOM_OBJECT_NAMES, type RoomObject } from "@/lib/contracts/extra-games-more";
import { paragraphs } from "@/lib/games/extra-logic";
import { answerMatches, normalizeAnswer } from "@/lib/games/extra-logic-more";
import { heartPath } from "../../scene/heart";
import shared from "../games/games.module.css";
import { AnswerForm } from "./AnswerForm";
import type { ExtraGameProps } from "./ExtraGameHost";
import styles from "./escape-room.module.css";

const TREE_HEARTS = [
  [266, 104],
  [288, 120],
  [258, 140],
  [296, 152],
  [272, 168],
  [250, 180],
  [304, 184],
] as const;

/** The room's furniture, drawn in a 400 × 280 room. Each is decoration unless the config puts a riddle on it. */
const PROPS: Record<RoomObject, ReactNode> = {
  window: (
    <>
      <rect x="96" y="28" width="80" height="82" rx="3" className={styles.frame} />
      <rect x="101" y="33" width="70" height="72" className={styles.night} />
      {[
        [112, 46],
        [150, 42],
        [130, 66],
        [160, 78],
        [116, 90],
        [144, 96],
      ].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="1.8" className={styles.snow} />
      ))}
      <path d="M101 92 C 120 86 150 88 171 82 L171 105 L101 105 Z" className={styles.snow} />
      <path d="M136 33 L136 105 M101 69 L171 69" className={styles.bars} />
      <rect x="90" y="108" width="92" height="6" rx="2" className={styles.trim} />
    </>
  ),
  bookshelf: (
    <>
      <rect x="14" y="58" width="64" height="148" rx="2" className={styles.wood} />
      {[96, 132, 168].map((y) => (
        <rect key={y} x="14" y={y} width="64" height="4" className={styles.trim} />
      ))}
      {[
        [20, 66, 8, 30],
        [30, 70, 7, 26],
        [39, 64, 9, 32],
        [50, 72, 6, 24],
        [58, 68, 10, 28],
        [22, 104, 9, 28],
        [33, 100, 7, 32],
        [44, 108, 12, 24],
        [60, 102, 8, 30],
        [20, 140, 12, 28],
        [36, 138, 7, 30],
        [46, 142, 9, 26],
        [58, 136, 8, 32],
        [24, 176, 10, 30],
        [38, 180, 26, 10],
        [38, 170, 22, 10],
      ].map(([x, y, w, h], i) => (
        <rect key={i} x={x} y={y} width={w} height={h} rx="1" className={styles.book} data-shade={i % 3} />
      ))}
    </>
  ),
  fireplace: (
    <>
      <rect x="92" y="136" width="104" height="70" className={styles.brick} />
      <path d="M110 206 L110 170 C 110 152 178 152 178 170 L178 206 Z" className={styles.hearth} />
      <g className={styles.fire}>
        <path d="M122 204 C 118 190 128 184 130 172 C 136 184 140 186 138 204 Z" />
        <path d="M136 204 C 132 186 144 176 146 162 C 154 178 160 188 154 204 Z" />
        <path d="M152 204 C 150 192 158 186 160 176 C 166 188 170 194 166 204 Z" />
      </g>
      <rect x="84" y="128" width="120" height="10" rx="2" className={styles.trim} />
    </>
  ),
  stocking: (
    <>
      <path
        d="M182 138 L198 138 L198 166 C 198 172 194 176 188 176 L176 176 C 170 176 168 170 172 166 L182 160 Z"
        className={styles.stocking}
      />
      <rect x="180" y="136" width="20" height="8" rx="2" className={styles.cuff} />
    </>
  ),
  clock: (
    <>
      <circle cx="226" cy="54" r="19" className={styles.trim} />
      <circle cx="226" cy="54" r="15" className={styles.face} />
      <path d="M226 54 L226 44 M226 54 L233 58" className={styles.hands} />
      <circle cx="226" cy="54" r="1.6" className={styles.hands} />
    </>
  ),
  tree: (
    <>
      <rect x="272" y="186" width="12" height="18" className={styles.wood} />
      <path
        d="M278 70 L250 122 L262 122 L238 164 L252 164 L228 196 L328 196 L304 164 L318 164 L294 122 L306 122 Z"
        className={styles.tree}
      />
      {TREE_HEARTS.map(([x, y], i) => (
        <path key={i} d={heartPath(x, y, 9)} className={styles.ornament} />
      ))}
      <path d={heartPath(278, 66, 16)} className={styles.topper} />
    </>
  ),
  gift: (
    <>
      <rect x="306" y="182" width="32" height="24" rx="2" className={styles.gift} />
      <rect x="304" y="178" width="36" height="7" rx="1.5" className={styles.gift} />
      <path d="M322 178 L322 206 M304 181 L340 181" className={styles.ribbon} />
      <path d="M322 178 C 312 168 308 176 322 178 C 336 176 332 168 322 178 Z" className={styles.ribbon} />
    </>
  ),
};

/** Where to draw each object's glow ring and tick when it holds a riddle. */
const SPOT: Record<RoomObject, [number, number]> = {
  window: [136, 70],
  bookshelf: [46, 132],
  fireplace: [144, 176],
  stocking: [186, 158],
  clock: [226, 54],
  tree: [278, 140],
  gift: [322, 192],
};

const DRAW_ORDER: RoomObject[] = ["window", "bookshelf", "fireplace", "clock", "tree", "gift", "stocking"];

type Open = { kind: "lock"; index: number } | { kind: "door" } | null;

/** Escape room: one cozy room. Each riddle you solve gives a character of the door code; the code opens the door. */
export function EscapeRoom({ config, text, reduced, setHint, onComplete }: ExtraGameProps<"escape-room">) {
  const locks = config.locks;
  const [solved, setSolved] = useState<boolean[]>(() => locks.map(() => false));
  const [open, setOpen] = useState<Open>(null);
  const [escaped, setEscaped] = useState(false);
  const roomRef = useRef<SVGSVGElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const backRef = useRef<HTMLButtonElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const found = solved.filter(Boolean).length;
  const code = locks.map((l) => l.reward).join("");

  useEffect(() => setHint(null), [setHint]);
  useEffect(() => {
    if (open) panelRef.current?.scrollIntoView({ block: "nearest", behavior: reduced ? "auto" : "smooth" });
  }, [open, reduced]);
  useEffect(() => {
    if (!escaped) return;
    endRef.current?.focus({ preventScroll: true });
    endRef.current?.scrollIntoView({ block: "nearest", behavior: reduced ? "auto" : "smooth" });
    const id = setTimeout(onComplete, 1400);
    return () => clearTimeout(id);
  }, [escaped, reduced, onComplete]);

  function back() {
    const key = open?.kind === "lock" ? locks[open.index]!.object : "door";
    setOpen(null);
    requestAnimationFrame(() => roomRef.current?.querySelector<SVGGElement>(`[data-object="${key}"]`)?.focus());
  }

  function hotspot(key: string, label: string, onPick: () => void, state: { solved?: boolean; selected: boolean }) {
    return {
      role: "button",
      tabIndex: escaped ? -1 : 0,
      "aria-label": label,
      "aria-pressed": state.selected,
      className: styles.hotspot,
      "data-object": key,
      "data-solved": state.solved || undefined,
      onClick: () => !escaped && onPick(),
      onKeyDown: (e: KeyboardEvent) => {
        if (e.key !== "Enter" && e.key !== " ") return;
        e.preventDefault();
        if (!escaped) onPick();
      },
    };
  }

  const lockAt = (object: RoomObject) => locks.findIndex((l) => l.object === object);
  const current = open?.kind === "lock" ? locks[open.index] : undefined;

  return (
    <div className={styles.escape}>
      <svg ref={roomRef} viewBox="0 0 400 280" className={styles.room} data-escaped={escaped || undefined}>
        <rect width="400" height="210" className={styles.wall} />
        <rect y="206" width="400" height="74" className={styles.floor} />
        {[230, 252].map((y) => (
          <path key={y} d={`M0 ${y} L400 ${y}`} className={styles.plank} />
        ))}
        <rect y="200" width="400" height="7" className={styles.trim} />
        <ellipse cx="200" cy="244" rx="120" ry="18" className={styles.rug} />

        {/* The door, with warm light waiting behind it. */}
        <rect x="344" y="56" width="48" height="150" className={styles.light} />
        <g {...hotspot("door", text.escapeDoor, () => setOpen({ kind: "door" }), { selected: open?.kind === "door" })}>
          <rect x="334" y="52" width="66" height="156" className={styles.hit} />
          <g className={styles.door}>
            <rect x="344" y="56" width="48" height="150" rx="2" className={styles.doorPanel} />
            <rect x="350" y="64" width="36" height="58" rx="2" className={styles.doorInset} />
            <rect x="350" y="130" width="36" height="68" rx="2" className={styles.doorInset} />
            <path d={heartPath(368, 92, 18)} className={styles.ornament} />
            <circle cx="384" cy="134" r="3" className={styles.knob} />
          </g>
        </g>
        <rect x="340" y="52" width="56" height="156" rx="3" className={styles.doorFrame} />

        {DRAW_ORDER.map((object) => {
          const index = lockAt(object);
          if (index < 0) return <g key={object}>{PROPS[object]}</g>;
          const [x, y] = SPOT[object];
          const isSolved = solved[index];
          return (
            <g
              key={object}
              {...hotspot(object, ROOM_OBJECT_NAMES[object], () => setOpen({ kind: "lock", index }), {
                solved: isSolved,
                selected: open?.kind === "lock" && open.index === index,
              })}
            >
              {PROPS[object]}
              <circle cx={x} cy={y} r="33" className={styles.hit} />
              <circle cx={x} cy={y} r="24" className={styles.glow} />
              {isSolved && (
                <g transform={`translate(${x + 14} ${y - 16})`} className={styles.badge}>
                  <circle r="9" />
                  <text y="4">{locks[index]!.reward}</text>
                </g>
              )}
            </g>
          );
        })}
      </svg>

      <div className={styles.code} aria-label={text.escapeCode}>
        <p className={styles.count}>{fillText(text.escapeFound, { found, total: locks.length })}</p>
        <ol className={styles.slots}>
          {locks.map((l, i) => (
            <li key={i} className={styles.slot} data-found={solved[i] || undefined} data-testid="escape-slot">
              {solved[i] ? l.reward : "?"}
            </li>
          ))}
        </ol>
      </div>

      {escaped ? (
        <div ref={endRef} className={styles.escaped} tabIndex={-1} data-testid="escape-message">
          <svg viewBox="0 0 40 40" className={styles.seal} aria-hidden="true">
            <path d={heartPath(20, 21, 32)} />
          </svg>
          {config.door.title && <p className={styles.escapedTitle}>{config.door.title}</p>}
          {paragraphs(config.door.message).map((p, i) => (
            <p key={i} className={styles.escapedText}>
              {p}
            </p>
          ))}
        </div>
      ) : (
        open && (
          <div ref={panelRef} className={styles.panel} data-testid="escape-panel">
            <p className={styles.panelTitle}>{current ? ROOM_OBJECT_NAMES[current.object] : text.escapeDoor}</p>
            {open.kind === "door" ? (
              <AnswerForm
                key="door"
                prompt={text.escapeDoorPrompt}
                label={text.escapeCode}
                submit={text.escapeOpen}
                notQuite={text.escapeNotQuite}
                maxLength={code.length + 4}
                onAnswer={(v) => {
                  const ok = normalizeAnswer(v) === normalizeAnswer(code);
                  if (ok) setEscaped(true);
                  return ok;
                }}
                testId="escape-code"
              />
            ) : current && solved[open.index] ? (
              <p className={shared.feedback} data-tone="right">
                {fillText(text.escapeSolved, { reward: current.reward })}
              </p>
            ) : (
              current && (
                <AnswerForm
                  key={open.index}
                  prompt={current.prompt}
                  label={text.escapeAnswer}
                  submit={text.escapeCheck}
                  notQuite={text.escapeNotQuite}
                  clue={{ label: text.escapeClue, text: current.clue }}
                  onAnswer={(v) => {
                    const ok = answerMatches(v, current.answers);
                    if (ok) {
                      setSolved((s) => s.map((x, i) => x || i === open.index));
                      requestAnimationFrame(() => backRef.current?.focus({ preventScroll: true }));
                    }
                    return ok;
                  }}
                  testId="escape-answer"
                />
              )
            )}
            <button ref={backRef} type="button" className={shared.secondary} onClick={back} data-testid="escape-back">
              {text.escapeBack}
            </button>
          </div>
        )
      )}
    </div>
  );
}
