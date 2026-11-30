"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { fetchMediaUrl } from "./api-client";

/**
 * Development previews only: supplies media URLs directly, so a game can show its photos
 * without a signed-in session. The calendar never provides it.
 */
export const PreviewMediaContext = createContext<((day: number, file: string) => string) | null>(null);

/** Fetch a 120-second signed URL for one of an open day's private files. */
export function useSignedUrl(day: number, file: string | undefined) {
  const preview = useContext(PreviewMediaContext);
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!file || preview) return;
    let live = true;
    void fetchMediaUrl(day, file).then((r) => {
      if (live && r.kind === "ok") setUrl(r.data.url);
    });
    return () => {
      live = false;
    };
  }, [day, file, preview]);
  if (preview) return file ? preview(day, file) : null;
  return file ? url : null;
}
