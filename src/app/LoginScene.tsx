"use client";

import { useEffect, useState } from "react";
import { sceneAudio } from "./scene/audio";
import { Curtain } from "./scene/Curtain";
import { heartPath } from "./scene/heart";
import { usePageHidden, useReducedMotion, useScenePrefs } from "./scene/hooks";
import { useSceneSound } from "./scene/useSceneSound";
import { LoginForm } from "./LoginForm";
import styles from "./page.module.css";

/**
 * The closed theatre curtain with the sign-in card. Generic artwork only: no
 * names, messages, or progress. After the right password the card fades and
 * the calendar page parts the same curtain.
 */
export function LoginScene() {
  const hidden = usePageHidden();
  const reduced = useReducedMotion();
  const [prefs] = useScenePrefs();
  // Music waits silently here and starts once sign-in succeeds (LoginForm releases it).
  useSceneSound();
  useEffect(() => {
    sceneAudio.setHeld(true);
    return () => sceneAudio.setHeld(false);
  }, []);
  const [shiver, setShiver] = useState(0);
  const [leaving, setLeaving] = useState(false);

  return (
    <main className={styles.main}>
      <Curtain state="closed" shiver={shiver} sway={prefs.ambient && !reduced && !hidden && !leaving}>
        <div className={styles.card} data-leaving={leaving || undefined}>
          <svg className={styles.ornament} viewBox="0 0 120 20" aria-hidden="true">
            <path d="M4 10 H46 M74 10 H116" />
            <path d={heartPath(60, 10.5, 16)} className={styles.ornamentHeart} />
          </svg>
          <h1 className={styles.title}>For you</h1>
          <LoginForm onFailure={() => setShiver((n) => n + 1)} onSuccess={() => setLeaving(true)} />
        </div>
      </Curtain>
    </main>
  );
}
