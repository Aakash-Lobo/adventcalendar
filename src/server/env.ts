import "server-only";
import { z } from "zod";

const serverEnvSchema = z.object({
  SUPABASE_URL: z.url(),
  SUPABASE_PUBLISHABLE_KEY: z.string().min(1),
  RECIPIENT_ACCOUNT_EMAIL: z.email(),
  APP_ORIGIN: z.url(),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

let cached: ServerEnv | undefined;

/**
 * Server-only configuration for request handling. Deliberately excludes
 * SUPABASE_SECRET_KEY: request handlers never use admin credentials.
 */
export function serverEnv(): ServerEnv {
  if (!cached) {
    const parsed = serverEnvSchema.safeParse(process.env);
    if (!parsed.success) {
      const names = parsed.error.issues.map((i) => i.path.join(".")).join(", ");
      throw new Error(`Missing or invalid server environment variables: ${names}`);
    }
    cached = parsed.data;
  }
  return cached;
}
