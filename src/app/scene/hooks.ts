"use client";

import { useCallback, useSyncExternalStore } from "react";

/** Whether the tab is hidden; decorative motion and audio pause while it is. */
export function usePageHidden(): boolean {
  return useSyncExternalStore(
    (notify) => {
      document.addEventListener("visibilitychange", notify);
      return () => document.removeEventListener("visibilitychange", notify);
    },
    () => document.hidden,
    () => false,
  );
}

function useMedia(query: string): boolean {
  return useSyncExternalStore(
    (notify) => {
      const mq = window.matchMedia(query);
      mq.addEventListener("change", notify);
      return () => mq.removeEventListener("change", notify);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

export const useReducedMotion = () => useMedia("(prefers-reduced-motion: reduce)");
/** Mouse or trackpad: the only input that drives the cabinet's depth tilt. */
export const useFinePointer = () => useMedia("(hover: hover) and (pointer: fine)");

/**
 * Per-device scene preferences, saved locally. Music and effects are on by
 * default; music starts when the visitor signs in (a user action). Saved
 * sound preferences still wait for a user action in each fresh page session.
 */
export type ScenePrefs = { ambient: boolean; music: boolean; effects: boolean; muted: boolean };

const PREFS_KEY = "advent-scene-prefs";
const DEFAULT_PREFS: ScenePrefs = { ambient: true, music: true, effects: true, muted: false };

let cached: ScenePrefs | null = null;
const listeners = new Set<() => void>();

function readPrefs(): ScenePrefs {
  if (cached) return cached;
  try {
    const raw = JSON.parse(localStorage.getItem(PREFS_KEY) ?? "{}") as Partial<ScenePrefs>;
    cached = {
      ambient: typeof raw.ambient === "boolean" ? raw.ambient : DEFAULT_PREFS.ambient,
      music: typeof raw.music === "boolean" ? raw.music : DEFAULT_PREFS.music,
      effects: typeof raw.effects === "boolean" ? raw.effects : DEFAULT_PREFS.effects,
      muted: raw.muted === true,
    };
  } catch {
    cached = DEFAULT_PREFS;
  }
  return cached;
}

function writePrefs(next: ScenePrefs) {
  cached = next;
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(next));
  } catch {
    // Private mode or full storage: keep the in-memory value for this page.
  }
  listeners.forEach((l) => l());
}

export function useScenePrefs(): [ScenePrefs, (patch: Partial<ScenePrefs>) => void] {
  const prefs = useSyncExternalStore(
    (notify) => {
      listeners.add(notify);
      return () => listeners.delete(notify);
    },
    readPrefs,
    () => DEFAULT_PREFS,
  );
  const update = useCallback((patch: Partial<ScenePrefs>) => writePrefs({ ...readPrefs(), ...patch }), []);
  return [prefs, update];
}
