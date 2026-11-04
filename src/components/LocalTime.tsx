"use client";
import { useEffect, useState } from "react";

const OPTS: Intl.DateTimeFormatOptions = { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" };

/** Formats a timestamp in the viewer's own timezone (server render falls back to UTC until hydration). */
export function LocalTime({ iso, zone = false }: { iso: string | null; zone?: boolean }) {
  const opts = zone ? { ...OPTS, timeZoneName: "short" as const } : OPTS;
  const [text, setText] = useState(() => (iso ? new Date(iso).toLocaleString("en-US", { ...opts, timeZone: "UTC" }) : "—"));
  useEffect(() => {
    if (iso) setText(new Date(iso).toLocaleString("en-US", opts));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [iso]);
  return <time dateTime={iso ?? undefined}>{text}</time>;
}
