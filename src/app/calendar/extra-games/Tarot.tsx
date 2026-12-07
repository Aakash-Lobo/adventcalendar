"use client";

import { useEffect, useRef, useState } from "react";
import { fillText } from "@/lib/calendar-view";
import type { TAROT_SYMBOLS } from "@/lib/contracts/extra-games-more";
import { REVERSED_LINES, TAROT_DECK, THEME_ENDINGS, drawSpread, readingFor, spreadEnding } from "@/lib/games/tarot-deck";
import { heartPath } from "../../scene/heart";
import type { ExtraGameProps } from "./ExtraGameHost";
import styles from "./tarot.module.css";

type Symbol = (typeof TAROT_SYMBOLS)[number];
const FAN = 7;

const star = (r: number, inner: number) =>
  Array.from({ length: 10 }, (_, i) => {
    const rr = i % 2 ? inner : r;
    const t = (Math.PI * i) / 5;
    return `${(rr * Math.sin(t)).toFixed(1)},${(-rr * Math.cos(t)).toFixed(1)}`;
  }).join(" ");

/** Original card faces, drawn in gold on a 40 × 40 box centred on 0,0. */
function CardSymbol({ symbol }: { symbol: Symbol }) {
  switch (symbol) {
    case "heart":
      return <path d={heartPath(0, 1, 30)} className={styles.fill} />;
    case "moon":
      return <path d="M5 -14 A 15 15 0 1 0 5 14 A 11 11 0 1 1 5 -14 Z" className={styles.fill} />;
    case "sun":
      return (
        <g>
          <circle r="7" className={styles.fill} />
          {Array.from({ length: 8 }, (_, i) => (
            <path key={i} d="M0 -10 L0 -16" transform={`rotate(${i * 45})`} className={styles.line} />
          ))}
        </g>
      );
    case "star":
      return <polygon points={star(15, 6.5)} className={styles.fill} />;
    case "key":
      return (
        <g className={styles.line}>
          <circle cy="-9" r="5.5" />
          <path d="M0 -3.5 L0 15 M0 9 L5 9 M0 13 L4 13" />
        </g>
      );
    case "dove":
      return (
        <path
          d="M-15 4 C -8 4 -4 0 -2 -6 C 2 -14 10 -15 15 -12 L 11 -9 C 8 -3 6 2 2 6 C 8 6 12 9 14 13 C 6 12 -4 12 -10 9 Z"
          className={styles.fill}
        />
      );
    case "candle":
      return (
        <g>
          <rect x="-5" y="-4" width="10" height="18" rx="1.5" className={styles.fill} />
          <path d="M0 -6 C -4 -10 -2 -14 0 -17 C 2 -14 4 -10 0 -6 Z" className={styles.flame} />
        </g>
      );
    case "rose":
      return (
        <g>
          <circle r="11" className={styles.fill} />
          <path d="M0 0 m-3 0 a3 3 0 1 1 6 0 a6 6 0 1 1 -12 0 a9 9 0 1 1 18 0" className={styles.inkLine} />
          <path d="M0 11 L0 17 M0 14 C 4 12 7 13 8 15" className={styles.line} />
        </g>
      );
    case "ring":
      return (
        <g>
          <circle cy="3" r="10" className={styles.line} />
          <polygon points="0,-15 5,-10 0,-6 -5,-10" className={styles.fill} />
        </g>
      );
    case "snowflake":
      return (
        <g className={styles.line}>
          {Array.from({ length: 6 }, (_, i) => (
            <path key={i} d="M0 0 L0 -15 M0 -9 L-4 -13 M0 -9 L4 -13" transform={`rotate(${i * 60})`} />
          ))}
        </g>
      );
  }
}

/**
 * Tarot: tap any card in the fan. One card is drawn at random for each
 * position, sometimes reversed, each with its reading; the spread's leading
 * theme (or a special pair) decides the ending. Replay draws a new spread.
 */
export function Tarot({ config, text, setHint, onComplete }: ExtraGameProps<"tarot">) {
  const [spread] = useState(() =>
    drawSpread(config.deck ?? TAROT_DECK, config.positions.length).map(({ card, reversed }, i) => ({
      position: config.positions[i]!,
      name: card.name,
      symbol: card.symbol,
      theme: card.theme,
      reversed,
      reading: `${readingFor(card, i)}${reversed ? ` ${REVERSED_LINES[i % REVERSED_LINES.length]}` : ""}`,
    })),
  );
  const [ending] = useState(() => spreadEnding(spread, { ...THEME_ENDINGS, ...config.endings }, config.deck ? [] : undefined));
  const total = spread.length;
  const [drawn, setDrawn] = useState(0);
  const [fan, setFan] = useState(() => Array.from({ length: Math.max(FAN, total + 2) }, (_, i) => i));
  const fanRef = useRef<HTMLDivElement>(null);
  const finished = drawn === total;

  useEffect(() => setHint(null), [setHint]);
  useEffect(() => {
    if (!finished) return;
    const id = setTimeout(onComplete, 1100);
    return () => clearTimeout(id);
  }, [finished, onComplete]);

  function draw(back: number) {
    if (finished) return;
    setFan((f) => f.filter((b) => b !== back));
    setDrawn((d) => d + 1);
    // Keep keyboard focus in the fan.
    requestAnimationFrame(() => fanRef.current?.querySelector<HTMLButtonElement>("button")?.focus());
  }

  const latest = drawn > 0 ? spread[drawn - 1] : undefined;
  const speech = latest ? latest.reading : config.greeting;

  return (
    <div className={styles.tarot}>
      <svg viewBox="0 0 320 170" className={styles.scene} aria-hidden="true">
        <path d="M20 170 L20 60 C 20 18 300 18 300 60 L300 170 Z" className={styles.arch} />
        {/* The reader: a cloaked, hooded figure with two gold glints for eyes. */}
        <path
          d="M160 34 C 128 34 116 64 116 92 C 116 104 104 116 92 132 L 228 132 C 216 116 204 104 204 92 C 204 64 192 34 160 34 Z"
          className={styles.cloak}
        />
        <ellipse cx="160" cy="80" rx="24" ry="28" className={styles.face} />
        <g className={styles.eyes}>
          <circle cx="151" cy="78" r="2.6" />
          <circle cx="169" cy="78" r="2.6" />
        </g>
        <path d="M150 46 L160 38 L170 46" className={styles.hoodTrim} />
        <path d={heartPath(160, 116, 14)} className={styles.brooch} />
        {/* Table, cloth, candle and crystal. */}
        <ellipse cx="160" cy="146" rx="150" ry="22" className={styles.table} />
        <path d="M30 146 C 70 158 250 158 290 146 L 296 170 L 24 170 Z" className={styles.cloth} />
        <g transform="translate(58 112)">
          <rect x="-6" y="0" width="12" height="28" rx="2" className={styles.candle} />
          <path d="M0 -2 C -6 -8 -3 -15 0 -20 C 3 -15 6 -8 0 -2 Z" className={styles.candleFlame} />
          <circle cy="-10" r="16" className={styles.candleGlow} />
        </g>
        <g transform="translate(258 124)">
          <rect x="-14" y="10" width="28" height="8" rx="2" className={styles.stand} />
          <circle r="16" className={styles.crystal} />
          <circle cx="-6" cy="-6" r="4" className={styles.crystalShine} />
        </g>
      </svg>

      <div className={styles.speech} aria-live="polite" data-testid="tarot-speech">
        <p className={styles.reader}>{config.reader}</p>
        <p>{speech}</p>
        {finished && (
          <>
            <p className={styles.verdictTitle}>{text.tarotVerdict}</p>
            <p className={styles.closing} data-testid="tarot-ending" data-theme={ending.theme ?? "pair"}>
              {ending.ending}
            </p>
            {config.closing && <p className={styles.closing}>{config.closing}</p>}
          </>
        )}
      </div>

      <p className={styles.count}>{fillText(text.tarotDrawn, { drawn, total })}</p>

      <ol className={styles.spread} style={{ ["--n" as string]: total }}>
        {spread.map((card, i) => (
          <li key={i} className={styles.slot}>
            <span className={styles.position}>{card.position}</span>
            {i < drawn ? (
              <div className={styles.card} data-testid="tarot-card" data-symbol={card.symbol} data-reversed={card.reversed || undefined}>
                <svg viewBox="-20 -20 40 40" className={styles.symbol} aria-hidden="true">
                  <CardSymbol symbol={card.symbol} />
                </svg>
                <span className={styles.cardName}>{card.name}</span>
              </div>
            ) : (
              <div className={styles.empty} />
            )}
          </li>
        ))}
      </ol>

      {!finished && (
        <div
          ref={fanRef}
          className={styles.fan}
          role="group"
          aria-label={text.tarotDeck}
          style={{ ["--count" as string]: fan.length }}
        >
          {fan.map((back, i) => (
            <button
              key={back}
              type="button"
              className={styles.back}
              style={{ ["--i" as string]: i }}
              aria-label={fillText(text.tarotDraw, { n: drawn + 1 })}
              data-back={back}
              onClick={() => draw(back)}
            >
              <svg viewBox="-20 -30 40 60" aria-hidden="true">
                <path d={heartPath(0, 0, 16)} />
                <polygon points={star(6, 2.6)} transform="translate(0 -18)" />
                <polygon points={star(6, 2.6)} transform="translate(0 18)" />
              </svg>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
