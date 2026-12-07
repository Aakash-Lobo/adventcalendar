"use client";

import { useEffect, useRef, useState } from "react";
import { fillText } from "@/lib/calendar-view";
import { paragraphs } from "@/lib/games/extra-logic";
import { answerMatches } from "@/lib/games/extra-logic-more";
import { heartPath } from "../../scene/heart";
import { AnswerForm } from "./AnswerForm";
import type { ExtraGameProps } from "./ExtraGameHost";
import styles from "./password-vault.module.css";

const BOLTS = 8;
const TICKS = 24;

type Lock = { kind: "layer" | "penalty"; index: number } | { kind: "password" };

/**
 * Password vault: answer each question, then the password; the door swings
 * open on a glowing heart. A wrong answer costs a heart and bolts on a
 * penalty lock (each penalty once), to be answered after the current one.
 */
export function PasswordVault({ config, text, reduced, setHint, mistake, onComplete }: ExtraGameProps<"password-vault">) {
  const layers = config.layers;
  const [queue, setQueue] = useState<Lock[]>(() => [
    ...layers.map((_, index) => ({ kind: "layer" as const, index })),
    { kind: "password" as const },
  ]);
  const [penaltiesUsed, setPenaltiesUsed] = useState(0);
  const [wrongLine, setWrongLine] = useState<string>(text.vaultNotQuite);
  const [step, setStep] = useState(0);
  const locks = queue.length;
  const open = step >= locks;
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => setHint(null), [setHint]);
  useEffect(() => {
    if (!open) return;
    endRef.current?.focus({ preventScroll: true });
    endRef.current?.scrollIntoView({ block: "nearest", behavior: reduced ? "auto" : "smooth" });
    const id = setTimeout(onComplete, 1600);
    return () => clearTimeout(id);
  }, [open, reduced, onComplete]);

  const lock = queue[step];
  const question =
    lock?.kind === "layer"
      ? { prompt: layers[lock.index]!.question, answers: layers[lock.index]!.answers, clue: layers[lock.index]!.clue }
      : lock?.kind === "penalty"
        ? { prompt: config.penalties[lock.index]!.question, answers: config.penalties[lock.index]!.answers, clue: config.penalties[lock.index]!.clue }
        : { prompt: config.password.clue, answers: config.password.answers, clue: undefined };
  const layerNumber = queue.slice(0, step + 1).filter((l) => l.kind !== "password").length;

  function answer(v: string) {
    if (answerMatches(v, question.answers)) {
      setStep((s) => s + 1);
      return true;
    }
    if (penaltiesUsed < config.penalties.length) {
      const added: Lock = { kind: "penalty", index: penaltiesUsed };
      setQueue((q) => [...q.slice(0, step + 1), added, ...q.slice(step + 1)]);
      setPenaltiesUsed((n) => n + 1);
      setWrongLine(text.vaultAdded);
      mistake(text.vaultAdded);
    } else {
      setWrongLine(text.vaultNotQuite);
      mistake();
    }
    return false;
  }

  return (
    <div className={styles.vault}>
      <svg viewBox="0 0 300 270" className={styles.safe} data-open={open || undefined} aria-hidden="true">
        <rect x="14" y="10" width="272" height="250" rx="18" className={styles.body} />
        <rect x="24" y="20" width="252" height="230" rx="12" className={styles.bodyInset} />

        {/* One light per lock, along the top. */}
        {queue.map((l, i) => (
          <circle
            key={i}
            cx={150 + (i - (locks - 1) / 2) * Math.min(18, 236 / Math.max(1, locks - 1))}
            cy="34"
            r={locks > 12 ? 4 : 5}
            className={styles.lamp}
            data-on={i < step || undefined}
            data-penalty={l.kind === "penalty" || undefined}
            data-testid="vault-lamp"
          />
        ))}

        {/* What waits inside. */}
        <circle cx="150" cy="148" r="92" className={styles.inside} />
        <g className={styles.prize}>
          <circle cx="150" cy="148" r="52" className={styles.prizeGlow} />
          <path d={heartPath(150, 150, 70)} className={styles.prizeHeart} />
        </g>

        <g className={styles.door}>
          <circle cx="150" cy="148" r="96" className={styles.doorFace} />
          <circle cx="150" cy="148" r="84" className={styles.doorRing} />
          <circle cx="150" cy="148" r="62" className={styles.doorRing} />
          {Array.from({ length: BOLTS }, (_, i) => (
            <g key={i} transform={`rotate(${(i * 360) / BOLTS} 150 148)`}>
              <rect x="144" y="44" width="12" height="22" rx="3" className={styles.bolt} />
            </g>
          ))}
          {/* The handle and the dial, which turns a notch for every lock opened. */}
          <g className={styles.dial} style={{ rotate: `${step * 120}deg` }}>
            {[0, 120, 240].map((a) => (
              <g key={a} transform={`rotate(${a} 150 148)`}>
                <rect x="147" y="92" width="6" height="30" rx="3" className={styles.spoke} />
                <circle cx="150" cy="92" r="7" className={styles.spokeEnd} />
              </g>
            ))}
            <circle cx="150" cy="148" r="30" className={styles.dialFace} />
            {Array.from({ length: TICKS }, (_, i) => (
              <path key={i} d="M150 120 L150 125" transform={`rotate(${(i * 360) / TICKS} 150 148)`} className={styles.tick} />
            ))}
            <path d={heartPath(150, 149, 18)} className={styles.dialHeart} />
          </g>
          <path d="M146 112 L150 104 L154 112 Z" className={styles.marker} />
          <rect x="242" y="124" width="14" height="48" rx="4" className={styles.hinge} />
        </g>
      </svg>

      {open ? (
        <div ref={endRef} className={styles.message} tabIndex={-1} data-testid="vault-message">
          <p className={styles.messageTitle}>{config.message.title}</p>
          {paragraphs(config.message.body).map((p, i) => (
            <p key={i} className={styles.messageText}>
              {p}
            </p>
          ))}
        </div>
      ) : (
        <div className={styles.panel}>
          <p className={styles.stepLabel} data-testid="vault-step" data-penalty={lock?.kind === "penalty" || undefined}>
            {lock?.kind === "password"
              ? text.vaultPassword
              : `${lock?.kind === "penalty" ? `${text.vaultPenalty} · ` : ""}${fillText(text.vaultLayer, { n: layerNumber, total: locks - 1 })}`}
          </p>
          <AnswerForm
            key={step}
            prompt={question.prompt}
            label={text.vaultAnswer}
            submit={text.vaultUnlock}
            notQuite={wrongLine}
            clue={question.clue ? { label: text.vaultClue, text: question.clue } : undefined}
            onAnswer={answer}
            testId="vault-answer"
          />
        </div>
      )}
    </div>
  );
}
