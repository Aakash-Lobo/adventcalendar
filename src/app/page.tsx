import { LoginForm } from "./LoginForm";
import styles from "./page.module.css";

// Generic, public page: no names, messages, or progress before login.
// The closed cabinet artwork arrives in Phase 4.
export default function Home() {
  return (
    <main className={styles.main}>
      <div>
        <h1 className={styles.title}>Advent Calendar</h1>
        <LoginForm />
      </div>
    </main>
  );
}
