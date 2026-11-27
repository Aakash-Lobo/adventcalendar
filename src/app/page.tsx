import styles from "./page.module.css";

// Phase 1 placeholder. The closed cabinet with its password field arrives in
// Phases 2–4. This page must never show personal names, messages, or progress.
export default function Home() {
  return (
    <main className={styles.main}>
      <div>
        <h1 className={styles.title}>Advent Calendar</h1>
        <p className={styles.note}>Something special is being prepared.</p>
      </div>
    </main>
  );
}
