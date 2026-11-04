"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { startAttempt } from "@/app/t/[token]/actions";

export function StartButton({ token, minutes }: { token: string; minutes: number }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  return (
    <div className="start">
      <button
        className="btn large"
        disabled={busy}
        onClick={async () => {
          if (!confirm(`Start now? You'll have ${minutes} minutes, and the timer can't be paused.`)) return;
          setBusy(true);
          const r = await startAttempt(token);
          if (!r.ok) {
            setErr(r.reason === "closed" ? "This link has expired." : "Something went wrong. Please try again.");
            setBusy(false);
            return;
          }
          router.refresh();
        }}
      >
        {busy ? "Starting…" : "Start assessment"}
      </button>
      {err && <p className="error-text">{err}</p>}
    </div>
  );
}
