import { z } from "zod";
import { audioFileSchema, gameConfigSchema, photoFileSchema } from "./games";
import { themeIdSchema } from "./theme";
import { UI_TEXT_KEYS, type UiTextKey } from "./ui-text";

export const DAY_COUNT = 24;

function isValidTimeZone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat("en", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

/** calendar.yaml — the small creator settings file. */
export const calendarSettingsSchema = z.strictObject({
  calendarId: z
    .string()
    .regex(/^[a-z0-9][a-z0-9-]{1,62}$/, "Use lowercase letters, numbers, and dashes (e.g. our-calendar-2026)"),
  year: z.number().int().min(2024).max(2100),
  timezone: z.string().refine(isValidTimeZone, "Not a recognised IANA timezone (e.g. Europe/Budapest)"),
  language: z.string().regex(/^[a-z]{2}(-[A-Z]{2})?$/, "Use a language code such as en or en-GB").default("en"),
  title: z.string().trim().min(1).max(80),
  names: z.strictObject({
    recipient: z.string().trim().min(1).max(40),
    creator: z.string().trim().min(1).max(40),
  }),
  appearance: z.strictObject({
    theme: themeIdSchema,
    panelLettering: z
      .strictObject({
        left: z.string().trim().max(40).optional(),
        right: z.string().trim().max(40).optional(),
      })
      .default({}),
  }),
  text: z
    .record(z.string(), z.string().trim().min(1))
    .default({})
    .superRefine((text, ctx) => {
      for (const key of Object.keys(text)) {
        if (!UI_TEXT_KEYS.includes(key as UiTextKey)) {
          ctx.addIssue({ code: "custom", message: `Unknown interface text key "${key}"`, path: [key] });
        }
      }
    }),
});
export type CalendarSettings = z.infer<typeof calendarSettingsSchema>;

/** Front matter of a numbered day file (days/01.md … days/24.md). */
export const dayFrontmatterSchema = z.strictObject({
  day: z.number().int().min(1).max(DAY_COUNT),
  /** Stable identifier; publication updates records by this ID without resetting progress. */
  id: z.string().regex(/^[a-z0-9][a-z0-9-]{1,62}$/, "Use lowercase letters, numbers, and dashes"),
  /** Only `ready` days can be published and revealed. */
  status: z.enum(["draft", "ready"]),
  title: z.string().trim().min(1).max(80).optional(),
  media: z
    .strictObject({
      photo: z
        .strictObject({
          file: photoFileSchema,
          alt: z.string().trim().min(1, "Describe the photo for screen readers"),
          caption: z.string().trim().min(1).optional(),
        })
        .optional(),
      audio: z
        .strictObject({
          file: audioFileSchema,
          label: z.string().trim().min(1),
        })
        .optional(),
    })
    .optional(),
  game: gameConfigSchema.optional(),
});
export type DayFrontmatter = z.infer<typeof dayFrontmatterSchema>;

/** A parsed day: front matter plus the Markdown message body. */
export type DayDefinition = DayFrontmatter & {
  /** Markdown message. Rendered without raw HTML or executable content. */
  message: string;
  /** Source file name, for validation messages. */
  fileName: string;
};

export type CalendarContent = {
  settings: CalendarSettings;
  days: DayDefinition[];
};
