"use client";

import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { fillText } from "@/lib/calendar-view";
import type { AnyFindItem } from "@/lib/contracts/extra-games-new";
import { pickOne } from "@/lib/games/extra-logic-new";
import { GameProgress } from "../games/GameHost";
import shared from "../games/games.module.css";
import type { Thing } from "./bedroom";
import type { ExtraGameProps } from "./ExtraGameHost";
import { SCENES } from "./find-scenes";
import styles from "./find-it.module.css";

/**
 * Find it: a busy, love-themed scene (the bedroom, or the Christmas living
 * room) and a list of things to find. Nothing is highlighted; Hint gives a
 * riddle-ish clue. Tapping a look-alike decoy, or something not on the list,
 * gets a funny line; furniture just answers back. Zoom enlarges the scene
 * inside a scrolling frame, in two steps for the denser Christmas room.
 */
export function FindIt({ config, text, reduced, setHint, mistake, onComplete }: ExtraGameProps<"find-it">) {
  const scene = SCENES[config.scene];
  const { w: ROOM_W, h: ROOM_H, things: THINGS, info: FIND_INFO } = scene;
  const wanted = useMemo(() => config.items.map((i) => i.item), [config.items]);
  const [found, setFound] = useState<AnyFindItem[]>([]);
  const [line, setLine] = useState<{ text: string; n: number } | null>(null);
  const [clue, setClue] = useState<string | null>(null);
  const [zoom, setZoom] = useState(0);
  const [pointer, setPointer] = useState({ x: ROOM_W / 2, y: ROOM_H / 2 });
  const svgRef = useRef<SVGSVGElement>(null);
  const finished = found.length === wanted.length;

  useEffect(() => {
    if (finished) return setHint(null);
    setHint(() => {
      const left = wanted.filter((w) => !found.includes(w));
      setClue(FIND_INFO[pickOne(left)]!.clue);
    });
  }, [finished, found, wanted, setHint, FIND_INFO]);
  useEffect(() => {
    if (!finished) return;
    const id = setTimeout(onComplete, reduced ? 800 : 1800);
    return () => clearTimeout(id);
  }, [finished, reduced, onComplete]);

  const say = (t: string) => setLine((l) => ({ text: t, n: (l?.n ?? 0) + 1 }));

  function look(x: number, y: number, target: Thing | undefined) {
    if (finished) return;
    // Something on the list, at or right beside the tap.
    const near = THINGS.filter((t) => t.find && wanted.includes(t.find) && !found.includes(t.find))
      .map((t) => ({ t, d: Math.hypot(t.x - x, t.y - y) }))
      .filter(({ t, d }) => d <= scene.near || t === target)
      .sort((a, b) => (a.t === target ? -1 : b.t === target ? 1 : a.d - b.d))[0];
    if (near) {
      const item = near.t.find!;
      setFound((f) => [...f, item]);
      setClue(null);
      say(config.items.find((i) => i.item === item)!.line ?? FIND_INFO[item]!.found);
      return;
    }
    if (!target) return say("Just wall. Very nice wall, though.");
    if (target.find && found.includes(target.find)) return say(`${FIND_INFO[target.find]!.name}: already found.`);
    if (target.find) return mistake(`${FIND_INFO[target.find]!.name}. Lovely, but it isn't on your list.`);
    if (target.free) return say(target.line ?? "");
    mistake(target.line);
  }

  const toRoom = (clientX: number, clientY: number) => {
    const r = svgRef.current!.getBoundingClientRect();
    return { x: ((clientX - r.left) / r.width) * ROOM_W, y: ((clientY - r.top) / r.height) * ROOM_H };
  };
  const thingFrom = (el: Element | null) => {
    const id = el?.closest<SVGGElement>("[data-thing]")?.dataset.thing;
    return THINGS.find((t) => t.id === id);
  };

  function tap(e: PointerEvent) {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const p = toRoom(e.clientX, e.clientY);
    setPointer(p);
    look(p.x, p.y, thingFrom(e.target as Element));
  }

  function onKey(e: KeyboardEvent) {
    // Finer steps when zoomed in, so the pointer can reach small things.
    const step = (e.shiftKey ? 20 : 5) / scene.zooms[zoom]!;
    const move = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
    if (move) {
      e.preventDefault();
      setPointer((p) => ({ x: Math.min(ROOM_W, Math.max(0, p.x + move[0]!)), y: Math.min(ROOM_H, Math.max(0, p.y + move[1]!)) }));
      return;
    }
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    const r = svgRef.current!.getBoundingClientRect();
    const sx = r.left + (pointer.x / ROOM_W) * r.width;
    const sy = r.top + (pointer.y / ROOM_H) * r.height;
    const under = document.elementsFromPoint(sx, sy).find((el) => el.closest("[data-thing]") && svgRef.current?.contains(el));
    look(pointer.x, pointer.y, thingFrom(under ?? null));
  }

  return (
    <div className={styles.find}>
      <GameProgress template={text.findProgress} values={{ found: found.length, total: wanted.length }} />

      <section className={styles.list} aria-label={text.findList}>
        <ul>
          {wanted.map((item) => (
            <li key={item} data-found={found.includes(item) || undefined} data-testid="find-item">
              {FIND_INFO[item]!.name}
            </li>
          ))}
        </ul>
      </section>

      <div className={styles.frame} data-zoom={zoom || undefined} data-scene={config.scene} style={{ ["--zoom" as string]: `${scene.zooms[zoom]! * 100}%` }}>
        <svg
          ref={svgRef}
          viewBox={`0 0 ${ROOM_W} ${ROOM_H}`}
          className={styles.room}
          role="application"
          aria-label={text[scene.label]}
          tabIndex={0}
          onKeyDown={onKey}
          onPointerDown={tap}
          data-testid="find-room"
        >
          {scene.backdrop}
          {THINGS.map((t) => (
            <g key={t.id} data-thing={t.id}>
              {t.art}
            </g>
          ))}
          {THINGS.filter((t) => t.find && found.includes(t.find)).map((t) => (
            <circle key={`f-${t.id}`} cx={t.x} cy={t.y} r={config.scene === "christmas" ? 7 : 9} className={styles.ring} data-testid="find-ring" />
          ))}
          <g className={styles.pointer} transform={`translate(${pointer.x} ${pointer.y})`} aria-label={text.findPointer}>
            <circle r="6" />
            <path d="M-10 0 H-4 M4 0 H10 M0 -10 V-4 M0 4 V10" />
          </g>
        </svg>
      </div>

      <div className={shared.bar}>
        <button
          type="button"
          className={shared.secondary}
          onClick={() => setZoom((z) => (z + 1) % scene.zooms.length)}
          aria-pressed={zoom > 0}
          data-testid="find-zoom"
        >
          {zoom === scene.zooms.length - 1 ? text.findZoomOut : zoom === 0 ? text.findZoomIn : text.findZoomMore}
        </button>
      </div>

      <p className={styles.say} aria-live="polite" data-testid="find-line">
        <span key={line?.n}>{line?.text}</span>
      </p>
      {clue && (
        <p className={shared.hintText} data-testid="find-clue">
          {clue}
        </p>
      )}
      <p className={styles.srOnly}>{fillText(text.findProgress, { found: found.length, total: wanted.length })}</p>
    </div>
  );
}
