"use client";

import { useCallback, useEffect, useState } from "react";
import { sceneAudio } from "./audio";
import { usePageHidden, useScenePrefs, type ScenePrefs } from "./hooks";

/**
 * Wires saved sound preferences to the audio engine. Saved preferences never
 * start playback by themselves: in a fresh page session sound waits for the
 * visitor's first tap or key press. Returns a setter for use from controls
 * (itself a user action) and whether the browser refused playback.
 */
export function useSceneSound() {
  const [prefs, setPrefs] = useScenePrefs();
  const hidden = usePageHidden();
  const [blocked, setBlocked] = useState(false);

  useEffect(() => sceneAudio.configure(prefs), [prefs]);
  useEffect(() => sceneAudio.setHidden(hidden), [hidden]);

  const wants = !prefs.muted && (prefs.music || prefs.effects);
  useEffect(() => {
    if (!wants || sceneAudio.running) return;
    const onAction = () => void sceneAudio.unlock();
    window.addEventListener("pointerdown", onAction, { once: true });
    window.addEventListener("keydown", onAction, { once: true });
    return () => {
      window.removeEventListener("pointerdown", onAction);
      window.removeEventListener("keydown", onAction);
    };
  }, [wants]);

  const change = useCallback(
    async (patch: Partial<ScenePrefs>) => {
      setPrefs(patch);
      const next = { ...prefs, ...patch };
      if (next.muted || !(next.music || next.effects)) return setBlocked(false);
      setBlocked(!(await sceneAudio.unlock()));
    },
    [prefs, setPrefs],
  );

  return { prefs, change, blocked };
}
