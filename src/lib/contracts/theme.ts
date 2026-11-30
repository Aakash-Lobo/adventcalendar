import { z } from "zod";

/**
 * Cabinet colourways. All four ship to production and can be switched in
 * Sound & settings; `appearance.theme` is the default before one is chosen.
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
