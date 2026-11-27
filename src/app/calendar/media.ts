"use client";

import { useEffect, useState } from "react";
import { fetchMediaUrl } from "./api-client";

/** Fetch a 120-second signed URL for one of an open day's private files. */
export function useSignedUrl(day: number, file: string | undefined) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!file) return;
    let live = true;
    void fetchMediaUrl(day, file).then((r) => {
      if (live && r.kind === "ok") setUrl(r.data.url);
    });
    return () => {
      live = false;
    };
  }, [day, file]);
  return file ? url : null;
}
