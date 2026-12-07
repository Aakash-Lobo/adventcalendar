"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { fillText } from "@/lib/calendar-view";
import {
  ESCAPE_ITEM_NAMES,
  ROOM_OBJECT_NAMES,
  type EscapeItem,
  type RoomObject,
} from "@/lib/contracts/extra-games-more";
import { paragraphs } from "@/lib/games/extra-logic";
import { answerMatches, normalizeAnswer } from "@/lib/games/extra-logic-more";
import { pickOne } from "@/lib/games/extra-logic-new";
import { shuffle } from "@/lib/games/logic";
import { heartPath } from "../../scene/heart";
import shared from "../games/games.module.css";
import { AnswerForm } from "./AnswerForm";
import type { ExtraGameProps } from "./ExtraGameHost";
import styles from "./escape-room.module.css";

type Lock = ExtraGameProps<"escape-room">["config"]["locks"][number];

/** The love room's furniture, drawn in a 400 × 280 room. Each is decoration unless the config puts a puzzle on it. */
const PROPS: Record<RoomObject, ReactNode> = {
  "photo-frame": (
    <>
      <rect x="116" y="34" width="48" height="56" rx="2" className={styles.gilt} />
      <rect x="122" y="40" width="36" height="44" className={styles.photoBg} />
      <circle cx="134" cy="56" r="5" className={styles.skin} />
      <circle cx="147" cy="56" r="5" className={styles.skin} />
      <path d="M126 84 C 126 68 142 68 142 84 M139 84 C 139 68 155 68 155 84" className={styles.cloth} />
      <path d={heartPath(140.5, 46, 8)} className={styles.red} />
    </>
  ),
  diary: (
    <>
      <rect x="182" y="72" width="26" height="22" rx="2" className={styles.diary} />
      <path d="M186 72 V94" className={styles.goldLine} />
      <path d={heartPath(197, 83, 9)} className={styles.goldFill} />
      <rect x="205" y="80" width="6" height="6" rx="1" className={styles.goldFill} />
    </>
  ),
  letters: (
    <>
      {[0, 4, 8].map((d) => (
        <rect key={d} x={260 - d / 2} y={80 - d} width="30" height="16" rx="1" className={styles.paper} transform={`rotate(${d - 4} 275 88)`} />
      ))}
      <path d="M260 84 H290 M275 70 V96" className={styles.ribbon} />
      <path d={heartPath(275, 84, 7)} className={styles.red} />
    </>
  ),
  "music-box": (
    <>
      <rect x="160" y="136" width="34" height="18" rx="2" className={styles.wood} />
      <path d="M158 136 L162 124 L192 124 L196 136 Z" className={styles.woodLid} />
      <path d={heartPath(177, 145, 9)} className={styles.goldFill} />
      <path d="M196 144 h6 v-4" className={styles.goldLine} />
      <path d="M170 118 C 172 112 176 116 174 110 M184 116 C 186 110 190 114 188 108" className={styles.notes} />
    </>
  ),
  perfume: (
    <>
      <path d="M226 156 C 220 156 220 140 226 136 L246 136 C 252 140 252 156 246 156 Z" className={styles.glass} />
      <rect x="232" y="128" width="8" height="8" className={styles.goldFill} />
      <circle cx="236" cy="124" r="5" className={styles.bulbPump} />
      <path d={heartPath(236, 147, 10)} className={styles.blush} />
    </>
  ),
  "ring-box": (
    <>
      <rect x="282" y="142" width="28" height="16" rx="2" className={styles.velvet} />
      <path d="M282 142 L286 128 L306 128 L310 142 Z" className={styles.velvetLid} />
      <circle cx="296" cy="136" r="5" className={styles.ringBand} />
      <polygon points="296,126 300,130 296,133 292,130" className={styles.gem} />
    </>
  ),
  "record-player": (
    <>
      <rect x="22" y="188" width="82" height="18" rx="2" className={styles.wood} />
      <path d="M30 206 V214 M96 206 V214" className={styles.legs} />
      <rect x="28" y="154" width="70" height="34" rx="3" className={styles.woodLid} />
      <circle cx="56" cy="171" r="14" className={styles.vinyl} />
      <circle cx="56" cy="171" r="4" className={styles.red} />
      <path d="M86 158 L86 168 L68 176" className={styles.goldLine} />
    </>
  ),
  roses: (
    <>
      <path d="M108 248 L104 222 L132 222 L128 248 Z" className={styles.vase} />
      {[
        [110, 206],
        [120, 200],
        [130, 207],
        [116, 214],
        [126, 215],
      ].map(([x, y], i) => (
        <g key={i}>
          <path d={`M${x} ${y} L118 222`} className={styles.stem} />
          <circle cx={x} cy={y} r="5" className={styles.rose} />
        </g>
      ))}
    </>
  ),
  teddy: (
    <>
      <circle cx="216" cy="218" r="5" className={styles.fur} />
      <circle cx="236" cy="218" r="5" className={styles.fur} />
      <circle cx="226" cy="226" r="11" className={styles.fur} />
      <ellipse cx="226" cy="248" rx="14" ry="13" className={styles.fur} />
      <ellipse cx="226" cy="230" rx="4" ry="3" className={styles.muzzle} />
      <circle cx="222" cy="224" r="1.3" className={styles.eye} />
      <circle cx="230" cy="224" r="1.3" className={styles.eye} />
      <path d={heartPath(226, 249, 10)} className={styles.red} />
    </>
  ),
};

/** Where each object's glow ring sits. */
const SPOT: Record<RoomObject, [number, number]> = {
  "photo-frame": [140, 62],
  diary: [196, 84],
  letters: [276, 86],
  "music-box": [178, 142],
  perfume: [236, 146],
  "ring-box": [296, 142],
  "record-player": [62, 176],
  roses: [118, 222],
  teddy: [226, 236],
};

const DRAW_ORDER: RoomObject[] = ["photo-frame", "diary", "letters", "music-box", "perfume", "ring-box", "record-player", "roses", "teddy"];

const WRONG = [
  "Wrong. The room sighs, romantically.",
  "Not quite. The teddy bear looks disappointed.",
  "Nope. Somewhere, a violin plays a sad note.",
  "Wrong answer. Right person, though.",
];

type Open = { kind: "lock"; index: number } | { kind: "door" } | null;
type Text = ExtraGameProps<"escape-room">["text"];

/** A dial lock: one wheel per digit, turned up and down. */
function Dial({ lock, text, onTry }: { lock: Extract<Lock, { kind: "dial" }>; text: Text; onTry: (code: string) => void }) {
  const [digits, setDigits] = useState(() => lock.code.split("").map(() => 0));
  const turn = (i: number, by: number) => setDigits((d) => d.map((x, k) => (k === i ? (x + by + 10) % 10 : x)));
  return (
    <div className={styles.dial} data-testid="escape-dial">
      <p className={styles.prompt}>{lock.prompt}</p>
      <div className={styles.wheels}>
        {digits.map((d, i) => (
          <div key={i} className={styles.wheel}>
            <button type="button" className={shared.secondary} onClick={() => turn(i, 1)} aria-label={fillText(text.escapeDigitUp, { n: i + 1 })} data-testid="dial-up">
              ▲
            </button>
            <span className={styles.digit} aria-label={fillText(text.escapeDigit, { n: i + 1 })} data-testid="dial-digit">
              {d}
            </span>
            <button type="button" className={shared.secondary} onClick={() => turn(i, -1)} aria-label={fillText(text.escapeDigitDown, { n: i + 1 })}>
              ▼
            </button>
          </div>
        ))}
      </div>
      <button type="button" className={shared.primary} onClick={() => onTry(digits.join(""))} data-testid="dial-try">
        {text.escapeTry}
      </button>
    </div>
  );
}

/** An order lock: tap the steps in the right order. */
function Order({ lock, text, onTry }: { lock: Extract<Lock, { kind: "order" }>; text: Text; onTry: (order: string[]) => boolean }) {
  const [shown] = useState(() => {
    for (let i = 0; i < 20; i++) {
      const s = shuffle(lock.steps);
      if (s.join("|") !== lock.steps.join("|")) return s;
    }
    return [...lock.steps].reverse();
  });
  const [picked, setPicked] = useState<string[]>([]);
  function tap(step: string) {
    const next = [...picked, step];
    if (next.length < lock.steps.length) return setPicked(next);
    if (!onTry(next)) setPicked([]);
    else setPicked(next);
  }
  return (
    <div className={styles.order} data-testid="escape-order">
      <p className={styles.prompt}>{lock.prompt}</p>
      <ol className={styles.soFar} aria-label={text.escapeOrderSoFar}>
        {picked.map((p) => (
          <li key={p}>{p}</li>
        ))}
      </ol>
      <div className={styles.options}>
        {shown.map((s) => (
          <button key={s} type="button" className={shared.secondary} disabled={picked.includes(s)} onClick={() => tap(s)} data-testid="order-step">
            {s}
          </button>
        ))}
      </div>
      {picked.length > 0 && (
        <button type="button" className={shared.secondary} onClick={() => setPicked([])}>
          {text.escapeOrderReset}
        </button>
      )}
    </div>
  );
}

/** The open object's puzzle, whichever kind it is. */
function Puzzle({ lock, text, onSolve, onWrong }: { lock: Lock; text: Text; onSolve: () => void; onWrong: () => void }) {
  const [tried, setTried] = useState<number[]>([]); // wrong choices
  switch (lock.kind) {
    case "answer":
      return (
        <AnswerForm
          prompt={lock.prompt}
          label={text.escapeAnswer}
          submit={text.escapeCheck}
          notQuite={text.escapeNotQuite}
          clue={{ label: text.escapeClue, text: lock.clue }}
          onAnswer={(v) => {
            const ok = answerMatches(v, lock.answers);
            if (ok) onSolve();
            else onWrong();
            return ok;
          }}
          testId="escape-answer"
        />
      );
    case "dial":
      return <Dial lock={lock} text={text} onTry={(c) => (c === lock.code ? onSolve() : onWrong())} />;
    case "order":
      return (
        <Order
          lock={lock}
          text={text}
          onTry={(order) => {
            const ok = order.join("|") === lock.steps.join("|");
            if (ok) onSolve();
            else onWrong();
            return ok;
          }}
        />
      );
    case "choice":
      return (
        <div className={styles.choice} data-testid="escape-choice">
          <p className={styles.prompt}>{lock.prompt}</p>
          <div className={styles.options}>
            {lock.options.map((o, k) => (
              <button
                key={k}
                type="button"
                className={shared.secondary}
                disabled={tried.includes(k)}
                data-state={tried.includes(k) ? "tried" : undefined}
                onClick={() => {
                  if (k === lock.correct) onSolve();
                  else {
                    setTried((t) => [...t, k]);
                    onWrong();
                  }
                }}
                data-testid="choice-option"
              >
                {o}
              </button>
            ))}
          </div>
        </div>
      );
  }
}

/**
 * Escape room: a love-themed room. Puzzles hide in its objects: typed
 * answers, dial codes, things to put in order, and the right choice. Solving
 * one may reveal a character of the door code or put something in your
 * pocket; some objects stay locked until you use the right thing on them.
 * Wrong answers and wrong items get a funny line.
 */
export function EscapeRoom({ config, text, reduced, setHint, mistake, onComplete }: ExtraGameProps<"escape-room">) {
  const locks = config.locks;
  const [solved, setSolved] = useState<boolean[]>(() => locks.map(() => false));
  const [unlocked, setUnlocked] = useState<boolean[]>(() => locks.map((l) => !l.needs));
  const [doorUnlocked, setDoorUnlocked] = useState(!config.door.needs);
  const [pocket, setPocket] = useState<EscapeItem[]>([]);
  const [holding, setHolding] = useState<EscapeItem | null>(null);
  const [open, setOpen] = useState<Open>(null);
  const [note, setNote] = useState<string | null>(null);
  const [escaped, setEscaped] = useState(false);
  const roomRef = useRef<SVGSVGElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const backRef = useRef<HTMLButtonElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const rewards = locks.flatMap((l, i) => (l.reward ? [{ i, reward: l.reward }] : []));
  const code = rewards.map((r) => r.reward).join("");
  const found = solved.filter(Boolean).length;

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

  const wrong = () => mistake(pickOne(WRONG));

  function solve(index: number) {
    const lock = locks[index]!;
    setSolved((s) => s.map((x, i) => x || i === index));
    const bits = [text.escapeSolved];
    if (lock.reward) bits.push(fillText(text.escapeReward, { reward: lock.reward }));
    if (lock.gives) {
      setPocket((p) => [...p, lock.gives!]);
      bits.push(fillText(text.escapeGot, { item: ESCAPE_ITEM_NAMES[lock.gives] }));
    }
    setNote(bits.join(" "));
    requestAnimationFrame(() => backRef.current?.focus({ preventScroll: true }));
  }

  /** Tapping an object or the door: use what you're holding on it, or open its panel. */
  function pick(target: Open & object) {
    setNote(null);
    if (holding) {
      const item = holding;
      setHolding(null);
      const needs = target.kind === "door" ? (doorUnlocked ? undefined : config.door.needs) : unlocked[target.index] ? undefined : locks[target.index]!.needs;
      if (needs === item) {
        if (target.kind === "door") setDoorUnlocked(true);
        else setUnlocked((u) => u.map((x, i) => x || i === target.index));
        setPocket((p) => p.filter((x) => x !== item));
        setNote(fillText(text.escapeUsed, { item: ESCAPE_ITEM_NAMES[item] }));
      } else {
        mistake(text.escapeWrongItem);
      }
    }
    setOpen(target);
  }

  function back() {
    const key = open?.kind === "lock" ? locks[open.index]!.object : "door";
    setOpen(null);
    setNote(null);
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
      "data-holding": holding ? true : undefined,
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
  const index = open?.kind === "lock" ? open.index : -1;

  return (
    <div className={styles.escape}>
      <svg ref={roomRef} viewBox="0 0 400 280" className={styles.room} data-escaped={escaped || undefined}>
        <rect width="400" height="210" className={styles.wall} />
        {Array.from({ length: 24 }, (_, i) => (
          <path key={i} d={heartPath(20 + (i % 8) * 48 + (Math.floor(i / 8) % 2) * 24, 22 + Math.floor(i / 8) * 60, 6)} className={styles.paperHeart} />
        ))}
        <rect y="206" width="400" height="74" className={styles.floor} />
        {[230, 252].map((y) => (
          <path key={y} d={`M0 ${y} L400 ${y}`} className={styles.plank} />
        ))}
        <rect y="200" width="400" height="7" className={styles.trim} />
        <path d={heartPath(176, 250, 110)} transform="translate(176 250) scale(1 0.32) translate(-176 -250)" className={styles.rug} />
        {/* The sideboard and the shelf the small things sit on. */}
        <rect x="150" y="156" width="170" height="8" rx="2" className={styles.wood} />
        <rect x="156" y="164" width="158" height="42" className={styles.woodLid} />
        <path d="M156 185 H314 M235 164 V206" className={styles.goldLine} />
        <rect x="172" y="94" width="130" height="5" rx="1" className={styles.wood} />
        {/* String lights. */}
        <path d="M6 10 C 80 34 160 34 236 12 C 290 30 330 28 396 10" className={styles.string} />
        {[30, 70, 110, 150, 190, 230, 270, 310, 350].map((x, i) => (
          <circle key={x} cx={x} cy={i % 2 ? 26 : 22} r="2.4" className={styles.bulb} style={{ ["--b" as string]: `${i * 0.3}s` }} />
        ))}

        {/* The door, with warm light waiting behind it. */}
        <rect x="344" y="56" width="48" height="150" className={styles.light} />
        <g {...hotspot("door", text.escapeDoor, () => pick({ kind: "door" }), { selected: open?.kind === "door" })}>
          <rect x="334" y="52" width="66" height="156" className={styles.hit} />
          <g className={styles.door}>
            <rect x="344" y="56" width="48" height="150" rx="2" className={styles.doorPanel} />
            <rect x="350" y="64" width="36" height="58" rx="2" className={styles.doorInset} />
            <rect x="350" y="130" width="36" height="68" rx="2" className={styles.doorInset} />
            <path d={heartPath(368, 92, 18)} className={styles.ornament} />
            <circle cx="384" cy="134" r="3" className={styles.knob} />
            {!doorUnlocked && <rect x="378" y="140" width="10" height="9" rx="1.5" className={styles.padlock} />}
          </g>
        </g>
        <rect x="340" y="52" width="56" height="156" rx="3" className={styles.doorFrame} />

        {DRAW_ORDER.map((object) => {
          const i = lockAt(object);
          if (i < 0) return <g key={object}>{PROPS[object]}</g>;
          const [x, y] = SPOT[object];
          return (
            <g
              key={object}
              {...hotspot(object, ROOM_OBJECT_NAMES[object], () => pick({ kind: "lock", index: i }), {
                solved: solved[i],
                selected: open?.kind === "lock" && open.index === i,
              })}
            >
              {PROPS[object]}
              <circle cx={x} cy={y} r="32" className={styles.hit} />
              <circle cx={x} cy={y} r="24" className={styles.glow} />
              {!unlocked[i] && <path d={`M${x + 12} ${y + 8} h8 v7 h-8 Z M${x + 13.5} ${y + 8} v-3 a2.5 2.5 0 0 1 5 0 v3`} className={styles.padlock} />}
              {solved[i] && locks[i]!.reward && (
                <g transform={`translate(${x + 14} ${y - 16})`} className={styles.badge}>
                  <circle r="9" />
                  <text y="4">{locks[i]!.reward}</text>
                </g>
              )}
            </g>
          );
        })}
      </svg>

      <div className={styles.status}>
        <p className={styles.count}>{fillText(text.escapeFound, { found, total: locks.length })}</p>
        {rewards.length > 0 && (
          <ol className={styles.slots} aria-label={text.escapeCode}>
            {rewards.map((r) => (
              <li key={r.i} className={styles.slot} data-found={solved[r.i] || undefined} data-testid="escape-slot">
                {solved[r.i] ? r.reward : "?"}
              </li>
            ))}
          </ol>
        )}
        {pocket.length > 0 && (
          <div className={styles.pocket} role="group" aria-label={text.escapePocket}>
            <span className={styles.pocketLabel}>{text.escapePocket}</span>
            {pocket.map((item) => (
              <button
                key={item}
                type="button"
                className={shared.secondary}
                aria-pressed={holding === item}
                data-holding={holding === item || undefined}
                onClick={() => setHolding((h) => (h === item ? null : item))}
                data-testid="pocket-item"
                data-item={item}
              >
                {fillText(text.escapeHold, { item: ESCAPE_ITEM_NAMES[item] })}
              </button>
            ))}
          </div>
        )}
        {holding && <p className={styles.holding}>{fillText(text.escapeHolding, { item: ESCAPE_ITEM_NAMES[holding] })}</p>}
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
            {note && (
              <p className={shared.feedback} data-tone="right" data-testid="escape-note">
                {note}
              </p>
            )}
            {open.kind === "door" ? (
              !doorUnlocked ? (
                <p className={styles.prompt}>{text.escapeDoorNeeds}</p>
              ) : code ? (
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
                    else wrong();
                    return ok;
                  }}
                  testId="escape-code"
                />
              ) : (
                <button type="button" className={shared.primary} onClick={() => setEscaped(true)} data-testid="escape-open">
                  {text.escapeOpen}
                </button>
              )
            ) : current && solved[index] ? (
              !note && <p className={shared.feedback} data-tone="right">{text.escapeSolved}</p>
            ) : current && !unlocked[index] ? (
              <p className={styles.prompt} data-testid="escape-locked">
                {text.escapeLocked}
              </p>
            ) : (
              current && <Puzzle key={index} lock={current} text={text} onSolve={() => solve(index)} onWrong={wrong} />
            )}
            {current && !solved[index] && unlocked[index] && current.kind !== "answer" && (
              <details className={styles.clue}>
                <summary>{text.escapeClue}</summary>
                <p>{current.clue}</p>
              </details>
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
