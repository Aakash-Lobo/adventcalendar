import { z } from "zod";

/** A media file name relative to the content folder's `media/` directory. */
export const PHOTO_EXTENSIONS = [".jpg", ".jpeg", ".png", ".webp", ".avif"] as const;
export const AUDIO_EXTENSIONS = [".mp3", ".m4a", ".ogg"] as const;

const mediaFileSchema = (extensions: readonly string[]) =>
  z
    .string()
    .min(1)
    .regex(/^[A-Za-z0-9][A-Za-z0-9._\-/]*$/, "Use letters, numbers, dots, dashes, underscores, and folders only")
    .refine((name) => !name.split("/").includes(".."), "Must stay inside the media folder")
    .refine(
      (name) => extensions.some((ext) => name.toLowerCase().endsWith(ext)),
      `Must end with one of: ${extensions.join(", ")}`,
    );

export const photoFileSchema = mediaFileSchema(PHOTO_EXTENSIONS);
export const audioFileSchema = mediaFileSchema(AUDIO_EXTENSIONS);

export const photoRefSchema = z.strictObject({
  file: photoFileSchema,
  alt: z.string().trim().min(1, "Describe the photo for screen readers"),
});
