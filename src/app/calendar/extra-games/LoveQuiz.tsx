"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import type { ExtraConfigOf, ExtraText } from "@/lib/contracts/extra-games";
import { paragraphs } from "@/lib/games/extra-logic";
import { DODGE_SPOTS, dodge, pleaState, shrinkScale } from "@/lib/games/extra-logic-more";
import { heartPath } from "../../scene/heart";
import { GameProgress } from "../games/GameHost";
import shared from "../games/games.module.css";
import type { ExtraGameProps } from "./ExtraGameHost";
import styles from "./love-quiz.module.css";

type Question = ExtraConfigOf<"love-quiz">["questions"][number];
type ChoiceQ = Extract<Question, { kind: "choice" }>;
type YesNoQ = Extract<Question, { kind: "yes-no" }>;

/** Love quiz: funny and romantic questions, one at a time. "No" can never be chosen. */
export function LoveQuiz({ config, text, setHint, onComplete }: ExtraGameProps<"love-quiz">) {
  const total = config.questions.length;
  const [index, setIndex] = useState(0);
  const finished = index >= total;
  const finalRef = useRef<HTMLDivElement>(null);
  const question = config.questions[index];

  useEffect(() => setHint(null), [setHint]);
  useEffect(() => {
    if (!finished) return;
    finalRef.current?.focus({ preventScroll: true });
    const id = setTimeout(onComplete, 900);
    return () => clearTimeout(id);
  }, [finished, onComplete]);

  if (finished || !question) {
    return (
      <div ref={finalRef} className={styles.final} tabIndex={-1} data-testid="quiz-final">
        <svg viewBox="0 0 40 40" className={styles.seal} aria-hidden="true">
          <path d={heartPath(20, 21, 32)} />
        </svg>
        <p className={styles.finalTitle}>{config.final.title}</p>
        {paragraphs(config.final.message).map((p, i) => (
          <p key={i} className={styles.finalText}>
            {p}
          </p>
        ))}
      </div>
    );
  }

  const next = () => setIndex((i) => i + 1);
  return (
    <div className={styles.quiz}>
      <GameProgress template={text.quizProgress} values={{ n: index + 1, total }} />
      <div key={index} className={styles.card}>
        <p className={styles.question} data-testid="quiz-question">
          {question.question}
        </p>
        {question.kind === "choice" ? (
          <Choice q={question} text={text} onNext={next} />
        ) : (
          <YesNo q={question} text={text} onNext={next} />
        )}
      </div>
    </div>
  );
}

/** Feedback and the Next button, shown once a question is answered. */
function Answered({ reply, text, onNext }: { reply?: string; text: ExtraText; onNext: () => void }) {
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => ref.current?.focus({ preventScroll: true }), []);
  return (
    <div className={styles.answered}>
      {reply && (
        <p className={styles.reply} data-testid="quiz-reply">
          {reply}
        </p>
      )}
      <button ref={ref} type="button" className={shared.primary} onClick={onNext} data-testid="quiz-next">
        {text.quizNext}
      </button>
    </div>
  );
}

function Choice({ q, text, onNext }: { q: ChoiceQ; text: ExtraText; onNext: () => void }) {
  const [tried, setTried] = useState<number[]>([]);
  const [picked, setPicked] = useState<number | null>(null);
  const [nudge, setNudge] = useState<string | null>(null);

  function pick(i: number) {
    if (picked !== null || tried.includes(i)) return;
    if (q.correct !== undefined && i !== q.correct) {
      setTried((t) => [...t, i]);
      setNudge(q.options[i]?.reply ?? text.quizTryAgain);
      return;
    }
    setPicked(i);
    setNudge(null);
  }

  return (
    <>
      <div className={shared.options} role="group" aria-label={q.question}>
        {q.options.map((o, i) => {
          const state = picked === i ? "right" : tried.includes(i) ? "tried" : undefined;
          return (
            <button
              key={i}
              type="button"
              className={shared.option}
              data-state={state}
              aria-disabled={picked !== null || tried.includes(i) || undefined}
              onClick={() => pick(i)}
              data-testid="quiz-option"
            >
              {o.label}
            </button>
          );
        })}
      </div>
      <p className={shared.feedback} aria-live="polite" data-testid="quiz-feedback">
        {nudge}
      </p>
      {picked !== null && <Answered reply={q.options[picked]?.reply} text={text} onNext={onNext} />}
    </>
  );
}

function YesNo({ q, text, onNext }: { q: YesNoQ; text: ExtraText; onNext: () => void }) {
  const [presses, setPresses] = useState(0);
  const [spot, setSpot] = useState<number | null>(null);
  const [yes, setYes] = useState(false);
  const plea = pleaState(presses, q.pleas.length);
  const scale = shrinkScale(q.no === "shrink" ? presses : 0);
  const noIsYes = q.no === "plead" && plea.yes;

  function sayYes() {
    if (yes) return;
    if (!q.yesReply) return onNext();
    setYes(true);
  }

  function run() {
    setSpot((s) => dodge(s ?? 0));
    setPresses((p) => p + 1);
  }

  /** "No" never counts: it runs, pleads, shrinks or simply does nothing. */
  function pressNo() {
    if (yes) return;
    if (noIsYes) return sayYes();
    if (q.no === "run") return run();
    setPresses((p) => p + 1);
  }

  function onEnter(e: PointerEvent) {
    if (q.no === "run" && e.pointerType === "mouse" && !yes) run();
  }

  const nope =
    (q.no === "run" && presses >= 3) || (q.no === "same" && presses > 0) || (q.no === "shrink" && presses >= 3)
      ? text.quizNoNope
      : null;
  const noLabel = q.no === "plead" && plea.plea !== null ? (q.pleas[plea.plea] ?? text.quizNo) : text.quizNo;
  const where = spot === null ? undefined : DODGE_SPOTS[spot];

  return (
    <>
      <div className={styles.answers} data-mode={q.no} data-moved={where ? true : undefined}>
        <button
          type="button"
          className={`${shared.primary} ${styles.yes}`}
          style={{ ["--scale" as string]: scale.yes }}
          onClick={sayYes}
          aria-disabled={yes || undefined}
          data-testid="quiz-yes"
        >
          {text.quizYes}
        </button>
        <button
          key={q.no === "same" ? presses : undefined}
          type="button"
          className={`${noIsYes ? shared.primary : shared.secondary} ${styles.no}`}
          style={{
            ["--scale" as string]: scale.no,
            ...(where && { ["--x" as string]: `${where.x}%`, ["--y" as string]: `${where.y}%` }),
          }}
          onClick={pressNo}
          onPointerEnter={onEnter}
          aria-disabled={yes || undefined}
          data-testid="quiz-no"
          data-shake={(q.no === "same" && presses > 0) || undefined}
        >
          {noLabel}
        </button>
      </div>
      <p className={shared.feedback} aria-live="polite" data-testid="quiz-feedback">
        {!yes && nope}
      </p>
      {yes && <Answered reply={q.yesReply} text={text} onNext={onNext} />}
    </>
  );
}
