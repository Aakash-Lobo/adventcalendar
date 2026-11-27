import { cookies } from "next/headers";
import { THEME_COOKIE, themeIdSchema } from "@/lib/contracts/theme";
import { LoginScene } from "./LoginScene";

// Generic, public page: the closed cabinet and a password field beneath it.
// No names, messages, lettering, or progress before login.
export default async function Home() {
  const saved = themeIdSchema.safeParse((await cookies()).get(THEME_COOKIE)?.value);
  return <LoginScene theme={saved.success ? saved.data : "forest-gold"} />;
}
