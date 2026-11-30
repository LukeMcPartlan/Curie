"use client";
import { useEffect, useState } from "react";

/** Formats a date in the viewer's own timezone (the server doesn't know it, so format after mount). */
export function LocalTime({ iso, style = "full" }: { iso: string; style?: "full" | "short" }) {
  const [text, setText] = useState<string | null>(null);
  useEffect(() => {
    setText(new Date(iso).toLocaleString(undefined, { dateStyle: style === "full" ? "full" : "medium", timeStyle: "short" }));
  }, [iso, style]);
  return <time dateTime={iso}>{text ?? "…"}</time>;
}
