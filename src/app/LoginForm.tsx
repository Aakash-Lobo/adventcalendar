"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { DEFAULT_UI_TEXT } from "@/lib/contracts/ui-text";
import styles from "./page.module.css";

// Phase 2 functional login. Phase 4 places it beneath the closed cabinet.
export function LoginForm() {
  const router = useRouter();
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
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
        router.push("/calendar");
        return;
      }
      setError(true);
    } catch {
      setError(true);
    }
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
