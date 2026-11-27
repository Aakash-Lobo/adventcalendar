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
  /** Creator/development colour comparison; visual only. */
  themePreview: boolean;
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

/** Sound & settings: separate music/effects controls, overall mute, the effects toggle, and (preview only) the colour comparison. */
export function SettingsMenu({ text, prefs, onChange, blocked, themePreview, theme, onTheme, children }: Props) {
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
        className={styles.ghost}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((o) => !o)}
      >
        <svg viewBox="0 0 24 24" className={styles.icon} aria-hidden="true">
          {prefs.muted || !(prefs.music || prefs.effects) ? (
            <path d="M4 9h4l5-4v14l-5-4H4zM17 9l5 6M22 9l-5 6" />
          ) : (
            <path d="M4 9h4l5-4v14l-5-4H4zM16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" />
          )}
        </svg>
        {text.settings}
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

          {themePreview && (
            <fieldset className={styles.themes} data-testid="theme-selector">
              <legend>Cabinet colour (preview)</legend>
              {THEME_IDS.map((id) => (
                <label key={id} className={styles.themeOption} data-theme={id}>
                  <input type="radio" name="cabinet-theme" value={id} checked={theme === id} onChange={() => onTheme(id)} />
                  <span className={styles.swatch} aria-hidden="true" />
                  {THEME_LABELS[id]}
                </label>
              ))}
            </fieldset>
          )}
          {children}
        </div>
      )}
    </div>
  );
}
