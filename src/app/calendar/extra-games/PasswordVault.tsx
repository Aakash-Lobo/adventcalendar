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

/** Password vault: answer each question, then the password; the door swings open on a glowing heart. */
export function PasswordVault({ config, text, reduced, setHint, onComplete }: ExtraGameProps<"password-vault">) {
  const layers = config.layers;
  const locks = layers.length + 1; // the questions, then the password
  const [step, setStep] = useState(0);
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

  const layer = layers[step];
  const isPassword = step === layers.length;

  return (
    <div className={styles.vault}>
      <svg viewBox="0 0 300 270" className={styles.safe} data-open={open || undefined} aria-hidden="true">
        <rect x="14" y="10" width="272" height="250" rx="18" className={styles.body} />
        <rect x="24" y="20" width="252" height="230" rx="12" className={styles.bodyInset} />

        {/* One light per lock, along the top. */}
        {Array.from({ length: locks }, (_, i) => (
          <circle
            key={i}
            cx={150 + (i - (locks - 1) / 2) * 18}
            cy="34"
            r="5"
            className={styles.lamp}
            data-on={i < step || undefined}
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
          <p className={styles.stepLabel} data-testid="vault-step">
            {isPassword ? text.vaultPassword : fillText(text.vaultLayer, { n: step + 1, total: layers.length })}
          </p>
          <AnswerForm
            key={step}
            prompt={layer ? layer.question : config.password.clue}
            label={text.vaultAnswer}
            submit={text.vaultUnlock}
            notQuite={text.vaultNotQuite}
            clue={layer ? { label: text.vaultClue, text: layer.clue } : undefined}
            onAnswer={(v) => {
              const ok = answerMatches(v, layer ? layer.answers : config.password.answers);
              if (ok) setStep((s) => s + 1);
              return ok;
            }}
            testId="vault-answer"
          />
        </div>
      )}
    </div>
  );
}
