import { redirect } from "next/navigation";
import type { CalendarStatus } from "@/lib/contracts/api";
import { callRecipient } from "@/server/recipient";
import { SignOutButtons } from "./SignOutButtons";
import styles from "./calendar.module.css";

export const dynamic = "force-dynamic";

// Phase 2 functional view of server-enforced day states. Phase 3 builds the
// interactive daily flow and Phase 4 the finished cabinet scene.
export default async function CalendarPage() {
  const result = await callRecipient<CalendarStatus>("get_calendar_status");
  if (!result.ok) {
    if (result.status === 401) redirect("/");
    throw new Error("Calendar unavailable");
  }
  const status = result.data;
  const fmt = new Intl.DateTimeFormat("en-GB", {
    timeZone: status.calendar.timezone,
    dateStyle: "medium",
    timeStyle: "short",
  });

  return (
    <main className={styles.main}>
      <h1 className={styles.title}>{status.calendar.settings.title}</h1>
      <p>Server time: {fmt.format(new Date(status.serverNow))}</p>
      <p>Next unlock: {status.nextUnlockAt ? fmt.format(new Date(status.nextUnlockAt)) : "none — season complete"}</p>
      <ol className={styles.days}>
        {status.days.map((d) => (
          <li key={d.day} data-state={d.state}>
            Day {d.day}: {d.state}
            {d.state === "locked" ? ` (opens ${fmt.format(new Date(d.unlockAt))})` : ""}
          </li>
        ))}
      </ol>
      <SignOutButtons />
    </main>
  );
}
