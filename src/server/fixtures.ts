import "server-only";
import path from "node:path";
import { validateContentDir } from "@/lib/content/load";

/** Loads the committed synthetic fixtures. Development use only. */
export function loadFixtureContent() {
  return validateContentDir(path.join(process.cwd(), "content", "fixtures"));
}
