"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { paragraphs } from "@/lib/games/extra-logic";
import { heartPath } from "../../scene/heart";
import shared from "../games/games.module.css";
import type { ExtraGameProps } from "./ExtraGameHost";
import styles from "./extra-games.module.css";

/**
 * closed → opening (flap lifts) → rising (letter slides out) → open
 * open → lowering (letter slides back in) → closing (flap shuts) → closed
 */
type Phase = "closed" | "opening" | "rising" | "open" | "lowering" | "closing";

const NEXT: Partial<Record<Phase, { to: Phase; ms: number }>> = {
  opening: { to: "rising", ms: 650 },
  rising: { to: "open", ms: 1000 },
  lowering: { to: "closing", ms: 900 },
  closing: { to: "closed", ms: 650 },
};

const FLAP_OPEN: Phase[] = ["opening", "rising", "open", "lowering"];
const LETTER_OUT: Phase[] = ["rising", "open"];

/** How the letter sits in the envelope, as fractions of the envelope's height. */
const TUCKED_TOP = 0.08; // the letter's top edge inside a closed envelope
const OUT_BOTTOM = 0.38; // the letter's bottom edge, still in the pocket, when it is out (also in the CSS)
const FLAP_ROOM = 0.62; // the lifted flap is 60% of the envelope's height

/** Letter: break the heart seal, the flap lifts, and the letter rises out; it folds back in again. */
export function Letter({ config, text, reduced, setHint, onComplete }: ExtraGameProps<"letter">) {
  const [phase, setPhase] = useState<Phase>("closed");
  const [size, setSize] = useState({ sheet: 0, envelope: 0 });
  const sheetRef = useRef<HTMLElement>(null);
  const envelopeRef = useRef<HTMLDivElement>(null);
  const sealRef = useRef<HTMLButtonElement>(null);
  const foldRef = useRef<HTMLButtonElement>(null);
  const wasRead = useRef(false);
  // Transitions start only after the first measured frame has been painted.
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (size.sheet === 0 || ready) return;
    const id = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(id);
  }, [size.sheet, ready]);

  useEffect(() => setHint(null), [setHint]);

  // The letter's height decides how far it travels and how much room it needs.
  const measure = useCallback(() => {
    const sheet = sheetRef.current;
    const envelope = envelopeRef.current;
    if (!sheet || !envelope) return;
    const next = { sheet: sheet.offsetHeight, envelope: envelope.offsetHeight };
    setSize((s) => (s.sheet === next.sheet && s.envelope === next.envelope ? s : next));
  }, []);
  useLayoutEffect(() => {
    measure();
    const observer = new ResizeObserver(measure);
    // Border boxes: the letter's bottom padding depends on the envelope's height.
    if (sheetRef.current) observer.observe(sheetRef.current, { box: "border-box" });
    if (envelopeRef.current) observer.observe(envelopeRef.current, { box: "border-box" });
    return () => observer.disconnect();
  }, [measure]);

  /** Measure again right before moving, so the letter never travels by a stale height. */
  function go(next: Phase) {
    measure();
    setPhase(next);
  }

  useEffect(() => {
    const next = NEXT[phase];
    if (!next) return;
    const t = setTimeout(() => setPhase(next.to), reduced ? 0 : next.ms);
    return () => clearTimeout(t);
  }, [phase, reduced]);

  useEffect(() => {
    if (phase === "open") {
      foldRef.current?.focus({ preventScroll: true });
      if (!wasRead.current) {
        wasRead.current = true;
        onComplete();
      }
    }
    if (phase === "closed" && wasRead.current) sealRef.current?.focus({ preventScroll: true });
  }, [phase, onComplete]);

  const out = LETTER_OUT.includes(phase);
  const { sheet: S, envelope: H } = size;
  const style = {
    // Room above the envelope: the lifted flap (60% of its height), or the whole risen letter.
    "--room": `${Math.max(FLAP_ROOM * H, out ? S - (1 - OUT_BOTTOM) * H + 12 : 0)}px`,
    // Tucked: shift the letter down until its top sits just inside the envelope.
    "--tuck": `${Math.max(0, S - (1 - OUT_BOTTOM - TUCKED_TOP) * H)}px`,
  } as CSSProperties;

  return (
    <div className={styles.letter}>
      <div
        className={styles.letterStage}
        style={style}
        data-phase={phase}
        data-flap={FLAP_OPEN.includes(phase) ? "open" : "closed"}
        data-out={out || undefined}
        data-measured={S > 0 || undefined}
        data-ready={ready || undefined}
        data-testid="envelope"
      >
        <div ref={envelopeRef} className={styles.envelope}>
          <div className={styles.envelopeBack} />
          <div className={styles.envelopePocket} />
          <div className={styles.envelopeFlap} />
          <button
            ref={sealRef}
            type="button"
            className={styles.seal}
            aria-label={text.letterOpenLabel}
            disabled={phase !== "closed"}
            onClick={() => go("opening")}
            data-testid="letter-open"
          >
            <svg viewBox="-12 -12 24 24" aria-hidden="true">
              <path d={heartPath(0, 0.8, 23)} />
            </svg>
            <span className={styles.sealText}>{text.letterOpen}</span>
          </button>
        </div>

        <article
          ref={sheetRef}
          className={styles.sheet}
          aria-hidden={phase !== "open" || undefined}
          inert={phase !== "open"}
          data-testid="letter-sheet"
        >
          {config.greeting && <p className={styles.sheetGreeting}>{config.greeting}</p>}
          {paragraphs(config.body).map((p, i) => (
            <p key={i} className={styles.sheetParagraph}>
              {p}
            </p>
          ))}
          {config.signature && <p className={styles.sheetSignature}>{config.signature}</p>}
          {config.drawing === "cow" && <CowDrawing />}
        </article>
      </div>

      <div className={`${shared.bar} ${styles.foldBar}`} data-shown={phase === "open" || undefined}>
        <button ref={foldRef} type="button" className={shared.secondary} onClick={() => go("lowering")} disabled={phase !== "open"}>
          {text.letterClose}
        </button>
      </div>
    </div>
  );
}

/** A cute cow, drawn in the letter's ink. Paper-filled shapes hide the lines behind them. */
function CowDrawing() {
  return (
    <svg className={styles.sheetDrawing} viewBox="0 0 140 96" role="img" aria-label="A drawing of a cow" data-testid="letter-drawing">
      <g fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        {/* tail */}
        <path d="M113 46c9 2 11 10 9 19" />
        <path className={styles.ink} d="M122 64c-3 1-4 5-1 7 3 1 5-2 4-5z" />
        {/* legs, behind the body */}
        <rect className={styles.paper} x="52" y="62" width="9" height="22" rx="3.5" />
        <rect className={styles.paper} x="66" y="62" width="9" height="20" rx="3.5" />
        <rect className={styles.paper} x="90" y="62" width="9" height="20" rx="3.5" />
        <rect className={styles.paper} x="103" y="62" width="9" height="22" rx="3.5" />
        <path d="M52 79h9M66 77h9M90 77h9M103 79h9" />
        {/* body and spots */}
        <rect className={styles.paper} x="44" y="36" width="72" height="34" rx="16" />
        <path className={styles.spot} d="M78 37c-2 6 3 10 9 9 6-1 8-6 6-9" />
        <path className={styles.spot} d="M98 54c-5-1-9 3-7 8 1 4 6 6 10 4" />
        <path className={styles.spot} d="M62 56c-4 0-5 5-2 7 3 2 7 0 6-4" />
        {/* horns and ears, behind the head */}
        <path d="M31 25c-3-4-2-9 2-11M49 25c3-4 2-9-2-11" />
        <ellipse className={styles.paper} cx="22" cy="33" rx="8" ry="4.2" transform="rotate(-24 22 33)" />
        <ellipse className={styles.paper} cx="58" cy="33" rx="8" ry="4.2" transform="rotate(24 58 33)" />
        {/* head, snout, face */}
        <ellipse className={styles.paper} cx="40" cy="39" rx="16" ry="15" />
        <ellipse className={styles.paper} cx="40" cy="51" rx="13" ry="8" />
        <path className={styles.ink} d="M34.5 50.5a1.6 2 0 1 0 0.1 0zM45.5 50.5a1.6 2 0 1 0 0.1 0z" />
        <circle className={styles.ink} cx="33.5" cy="37" r="2" />
        <circle className={styles.ink} cx="46.5" cy="37" r="2" />
        <path d="M37 56.5q3 2 6 0" />
        {/* a small heart */}
        <path className={styles.ink} d="M70 18c-1.2-2-4.2-1.2-4.2 1 0 1.8 2.3 3.2 4.2 4.8 1.9-1.6 4.2-3 4.2-4.8 0-2.2-3-3-4.2-1z" />
      </g>
    </svg>
  );
}
