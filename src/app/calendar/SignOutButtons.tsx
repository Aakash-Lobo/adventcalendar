"use client";

import { useRouter } from "next/navigation";
import type { UiText } from "@/lib/calendar-view";
import styles from "./calendar.module.css";

export function SignOutButtons({ text }: { text: UiText }) {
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
        {text.signOut}
      </button>
      <button type="button" className={styles.button} onClick={() => signOut(true)}>
        {text.signOutEverywhere}
      </button>
    </div>
  );
}
