"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { DEFAULT_UI_TEXT } from "@/lib/contracts/ui-text";
import { sceneAudio } from "./scene/audio";
import styles from "./page.module.css";

/** How long the card takes to fade before the calendar page takes over the curtain. */
const LEAVE_MS = 260;

type Props = {
  onFailure?: () => void;
  onSuccess?: () => void;
};

// Password-only login, on the sign-in card.
export function LoginForm({ onFailure, onSuccess }: Props) {
  const router = useRouter();
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // Unlock audio inside the submit gesture (some browsers require it); music stays held until success.
    void sceneAudio.unlock();
    const password = String(new FormData(event.currentTarget).get("password") ?? "");
    setBusy(true);
    setError(false);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (res.ok) {
        sceneAudio.setHeld(false);
        onSuccess?.();
        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        setTimeout(() => router.replace("/calendar"), reduced ? 0 : LEAVE_MS);
        return;
      }
      setError(true);
    } catch {
      setError(true);
    }
    onFailure?.();
    setBusy(false);
  }

  return (
    <form className={styles.form} onSubmit={submit}>
      <label htmlFor="password">{DEFAULT_UI_TEXT.passwordLabel}</label>
      <input
        id="password"
        name="password"
        type="password"
        autoComplete="current-password"
        required
        className={styles.input}
        aria-invalid={error}
        aria-describedby={error ? "login-error" : undefined}
      />
      <button type="submit" className={styles.button} disabled={busy}>
        {DEFAULT_UI_TEXT.signIn}
      </button>
      {error && (
        <p id="login-error" role="alert" className={styles.error}>
          {DEFAULT_UI_TEXT.signInError}
        </p>
      )}
    </form>
  );
}
