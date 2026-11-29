"use client";

import { useEffect, useId, useState, type FormEvent } from "react";
import { fillText } from "@/lib/calendar-view";
import { needleAngle, scaleBroken } from "@/lib/games/extra-logic";
import { heartPath } from "../../scene/heart";
import shared from "../games/games.module.css";
import type { ExtraGameProps } from "./ExtraGameHost";
import styles from "./extra-games.module.css";

const STEP_MS = 850;
const SETTLE_MS = 1700;

type Phase = { name: "input" } | { name: "calculating"; step: number } | { name: "result" };

/** Love calculator: a very scientific process that always lands on the configured score. */
export function LoveCalculator({ config, text, reduced, setHint, onComplete }: ExtraGameProps<"love-calculator">) {
  const id = useId();
  const [a, setA] = useState(config.names?.[0] ?? "");
  const [b, setB] = useState(config.names?.[1] ?? "");
  const [phase, setPhase] = useState<Phase>({ name: "input" });
  const broken = scaleBroken(config.score);

  useEffect(() => setHint(null), [setHint]);

  // Walk through the steps, then show the gauge, then finish once it settles.
  useEffect(() => {
    if (phase.name === "calculating") {
      const next = phase.step + 1 < config.steps.length ? { name: "calculating" as const, step: phase.step + 1 } : { name: "result" as const };
      const t = setTimeout(() => setPhase(next), STEP_MS);
      return () => clearTimeout(t);
    }
    if (phase.name === "result") {
      const t = setTimeout(onComplete, reduced ? 400 : SETTLE_MS);
      return () => clearTimeout(t);
    }
  }, [phase, config.steps.length, reduced, onComplete]);

  function calculate(e: FormEvent) {
    e.preventDefault();
    if (!a.trim() || !b.trim()) return;
    setPhase(reduced ? { name: "result" } : { name: "calculating", step: 0 });
  }

  if (phase.name === "input") {
    return (
      <form className={styles.calcForm} onSubmit={calculate}>
        <label className={styles.calcField} htmlFor={`${id}-a`}>
          {text.calcNameA}
          <input id={`${id}-a`} value={a} onChange={(e) => setA(e.target.value)} maxLength={40} autoComplete="off" />
        </label>
        <span className={styles.calcPlus} aria-hidden="true">
          <svg viewBox="-12 -12 24 24">
            <path d={heartPath(0, 0.6, 20)} />
          </svg>
        </span>
        <label className={styles.calcField} htmlFor={`${id}-b`}>
          {text.calcNameB}
          <input id={`${id}-b`} value={b} onChange={(e) => setB(e.target.value)} maxLength={40} autoComplete="off" />
        </label>
        <button type="submit" className={shared.primary} disabled={!a.trim() || !b.trim()} data-testid="calc-go">
          {text.calcButton}
        </button>
      </form>
    );
  }

  const shownSteps = phase.name === "calculating" ? config.steps.slice(0, phase.step + 1) : config.steps;
  const angle = needleAngle(config.score);

  return (
    <div className={styles.calc}>
      <p className={styles.calcNames}>
        {a.trim()} <span aria-hidden="true">♥</span> {b.trim()}
      </p>
      <ol className={styles.calcSteps} aria-live="polite">
        {shownSteps.map((step, i) => (
          <li key={i} data-current={(phase.name === "calculating" && i === phase.step) || undefined}>
            {step}
          </li>
        ))}
      </ol>
      {phase.name === "result" && (
        <div className={styles.gaugeWrap} data-broken={broken || undefined} data-testid="calc-result">
          <svg viewBox="-110 -104 220 122" className={styles.gauge} aria-hidden="true">
            <path d="M -90 0 A 90 90 0 0 1 90 0" className={styles.gaugeArc} />
            <path d="M -90 0 A 90 90 0 0 1 90 0" className={styles.gaugeFill} pathLength={100} style={{ strokeDasharray: `${Math.min(100, config.score)} 100` }} />
            {Array.from({ length: 11 }, (_, i) => (
              <line key={i} x1="0" y1="-74" x2="0" y2={i % 5 ? "-80" : "-84"} transform={`rotate(${-90 + i * 18})`} className={styles.gaugeTick} />
            ))}
            <text x="-90" y="16" className={styles.gaugeLabel}>0</text>
            <text x="0" y="-60" className={styles.gaugeLabel}>50</text>
            <text x="90" y="16" className={styles.gaugeLabel}>{broken ? "100+" : "100"}</text>
            {broken && <path d="M 62 -66 L 70 -54 L 64 -46 L 74 -34 L 70 -26" className={styles.gaugeCrack} />}
            <g className={styles.needle} style={{ ["--angle" as string]: `${angle}deg` }}>
              <path d="M -3 0 L 0 -80 L 3 0 Z" />
            </g>
            <circle r="7" className={styles.needleHub} />
          </svg>
          <p className={styles.calcScore} data-testid="calc-score">
            {fillText(text.calcScore, { score: config.score })}
          </p>
          {broken && <p className={styles.calcBroken}>{text.calcScaleBroken}</p>}
          <p className={styles.calcVerdict}>{config.verdict}</p>
        </div>
      )}
    </div>
  );
}
