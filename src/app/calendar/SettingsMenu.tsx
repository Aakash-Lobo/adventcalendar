"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import type { UiText } from "@/lib/calendar-view";
import { THEME_IDS, THEME_LABELS, type ThemeId } from "@/lib/contracts/theme";
import type { ScenePrefs } from "../scene/hooks";
import styles from "./calendar.module.css";

type Props = {
  text: UiText;
  prefs: ScenePrefs;
  onChange: (patch: Partial<ScenePrefs>) => void;
  blocked: boolean;
  /** Cabinet colour; visual only. */
  theme: ThemeId;
  onTheme: (theme: ThemeId) => void;
  /** Account actions shown at the end of the panel (sign out). */
  children?: ReactNode;
};

function Switch({ label, checked, onToggle }: { label: string; checked: boolean; onToggle: () => void }) {
  return (
    <button type="button" role="switch" aria-checked={checked} className={styles.switch} onClick={onToggle}>
      <span>{label}</span>
      <span className={styles.switchTrack} aria-hidden="true">
        <span className={styles.switchThumb} />
      </span>
    </button>
  );
}

/** Sound & settings: separate music/effects controls, overall mute, the effects toggle, and the cabinet colour. */
export function SettingsMenu({ text, prefs, onChange, blocked, theme, onTheme, children }: Props) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    const onPointer = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [open]);

  return (
    <div ref={rootRef} className={styles.settings}>
      <button
        ref={buttonRef}
        type="button"
        className={styles.iconButton}
        aria-label={text.settings}
        title={text.settings}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((o) => !o)}
      >
        <svg viewBox="0 0 24 24" className={styles.icon} aria-hidden="true">
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
        </svg>
      </button>

      {open && (
        <div id={panelId} className={styles.panel} role="group" aria-label={text.settings}>
          <Switch label={text.music} checked={prefs.music} onToggle={() => onChange({ music: !prefs.music, muted: false })} />
          <Switch label={text.soundEffects} checked={prefs.effects} onToggle={() => onChange({ effects: !prefs.effects, muted: false })} />
          <Switch label={text.muteAll} checked={prefs.muted} onToggle={() => onChange({ muted: !prefs.muted })} />
          <Switch label={text.ambientMotion} checked={prefs.ambient} onToggle={() => onChange({ ambient: !prefs.ambient })} />
          {blocked && (
            <p className={styles.panelNote} role="status">
              {text.soundBlocked}
            </p>
          )}

          <fieldset className={styles.themes} data-testid="theme-selector">
            <legend>Cabinet colour</legend>
            <div className={styles.swatches}>
              {THEME_IDS.map((id) => (
                <label key={id} className={styles.themeOption} data-theme={id} title={THEME_LABELS[id]}>
                  <input type="radio" name="cabinet-theme" value={id} checked={theme === id} onChange={() => onTheme(id)} />
                  <span className={styles.swatch} aria-hidden="true" />
                  <span className={styles.visuallyHidden}>{THEME_LABELS[id]}</span>
                </label>
              ))}
            </div>
          </fieldset>
          {children}
        </div>
      )}
    </div>
  );
}
