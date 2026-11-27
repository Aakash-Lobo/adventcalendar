"use client";

import type { ThemeId } from "@/lib/contracts/theme";
import { Cabinet } from "./scene/Cabinet";
import { useFinePointer, usePageHidden, useReducedMotion, useScenePrefs } from "./scene/hooks";
import { SceneBackdrop } from "./scene/SceneBackdrop";
import { LoginForm } from "./LoginForm";
import styles from "./page.module.css";

/** The closed cabinet with the password field beneath it. Generic artwork only. */
export function LoginScene({ theme }: { theme: ThemeId }) {
  const hidden = usePageHidden();
  const reduced = useReducedMotion();
  const finePointer = useFinePointer();
  const [prefs] = useScenePrefs();
  const ambient = prefs.ambient && !reduced;

  return (
    <div className={styles.app} data-theme={theme}>
      <SceneBackdrop paused={hidden} ambient={ambient} parallax={finePointer} />
      <main className={styles.main}>
        <h1 className={styles.title}>Advent Calendar</h1>
        <Cabinet open={false} tilt={finePointer && ambient} paused={hidden}>
          <div className={styles.placeholderGrid} aria-hidden="true">
            {Array.from({ length: 24 }, (_, i) => (
              <span key={i} />
            ))}
          </div>
        </Cabinet>
        <LoginForm />
      </main>
    </div>
  );
}
