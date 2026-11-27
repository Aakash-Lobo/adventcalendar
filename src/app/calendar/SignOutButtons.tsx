"use client";

import { useRouter } from "next/navigation";
import { DEFAULT_UI_TEXT } from "@/lib/contracts/ui-text";
import styles from "./calendar.module.css";

export function SignOutButtons() {
  const router = useRouter();

  async function signOut(everywhere: boolean) {
    await fetch("/api/auth/logout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ everywhere }),
    }).catch(() => undefined);
    router.replace("/");
    router.refresh();
  }

  return (
    <div className={styles.actions}>
      <button type="button" className={styles.button} onClick={() => signOut(false)}>
        {DEFAULT_UI_TEXT.signOut}
      </button>
      <button type="button" className={styles.button} onClick={() => signOut(true)}>
        {DEFAULT_UI_TEXT.signOutEverywhere}
      </button>
    </div>
  );
}
