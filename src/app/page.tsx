import { redirect } from "next/navigation";
import type { CalendarStatus } from "@/lib/contracts/api";
import { callRecipient } from "@/server/recipient";
import { LoginScene } from "./LoginScene";

// Generic, public page: the closed theatre curtain and the sign-in card.
// No names, messages, lettering, or progress before login.
// A visitor who is still signed in (valid application session) goes straight to the calendar.
export default async function Home() {
  const status = await callRecipient<CalendarStatus>("get_calendar_status");
  if (status.ok) redirect("/calendar");
  return <LoginScene />;
}
