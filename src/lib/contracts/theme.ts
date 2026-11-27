import { z } from "zod";

/**
 * Cabinet colourways under comparison. The final choice is made by the user
 * in Phase 7 and stored as `appearance.theme`; none is approved yet.
 */
export const THEME_IDS = ["forest-gold", "ivory-gold", "burgundy-gold", "midnight-gold"] as const;

export const themeIdSchema = z.enum(THEME_IDS);
export type ThemeId = z.infer<typeof themeIdSchema>;

export const THEME_LABELS: Record<ThemeId, string> = {
  "forest-gold": "Forest green & gold",
  "ivory-gold": "Ivory & gold",
  "burgundy-gold": "Burgundy & gold",
  "midnight-gold": "Midnight blue & gold",
};

/** Cookie remembering the cabinet colour a device last showed, so the login page matches it (a colour only). */
export const THEME_COOKIE = "cabinet-theme";
