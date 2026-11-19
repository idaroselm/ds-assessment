"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { startAttempt } from "@/app/t/[token]/actions";

export type RoleOption = { id: string; name: string; summary: string; detail: string };

/** Role picker + start button. The chosen role is locked in when the attempt starts. */
export function StartButton({ token, minutes, expiresAt, roles }: { token: string; minutes: number; expiresAt: string; roles: RoleOption[] }) {
  const router = useRouter();
  const [role, setRole] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const chosen = roles.find((r) => r.id === role);

  return (
    <div className="start">
      <h2>Which role are you applying for?</h2>
      <fieldset className="roles">
        <legend className="muted small">Everyone answers the same core section first. The second section depends on your role.</legend>
        {roles.map((r) => (
          <label key={r.id} className={`role ${role === r.id ? "checked" : ""}`}>
            {/* onClick as well as onChange: if the radio was checked before the page finished
                loading, clicking it again fires no change event but still needs to register. */}
            <input
              type="radio"
              name="role"
              value={r.id}
              checked={role === r.id}
              onChange={() => { setRole(r.id); setErr(null); }}
              onClick={() => { setRole(r.id); setErr(null); }}
            />
            <span>
              <strong>{r.name}</strong>
              <span className="role-summary">{r.summary}</span>
              <span className="muted small">{r.detail}</span>
            </span>
          </label>
        ))}
      </fieldset>
      <button
        className="btn large"
        disabled={busy || !role}
        onClick={async () => {
          if (!chosen) return;
          // The test ends at the start-by time, so starting late means less than the full time.
          const minutesLeft = Math.floor((new Date(expiresAt).getTime() - Date.now()) / 60_000);
          const time =
            minutesLeft < minutes
              ? `Heads up: the start-by time is in ${minutesLeft} minute${minutesLeft === 1 ? "" : "s"}, and the test ends then, so you'll have ${minutesLeft} minute${minutesLeft === 1 ? "" : "s"} instead of the full ${minutes}.`
              : `You'll have ${minutes} minutes.`;
          if (!confirm(`Start the ${chosen.name} assessment now?\n\n${time} The timer can't be paused, and you can't change roles after starting.`)) return;
          setBusy(true);
          const r = await startAttempt(token, chosen.id);
          if (!r.ok) {
            setErr(r.reason === "closed" ? "The start-by time has passed, so this assessment can no longer be started. Contact the person who sent you the link for a new one." : r.message ?? "Something went wrong. Please try again.");
            setBusy(false);
            return;
          }
          router.refresh();
        }}
      >
        {busy ? "Starting…" : chosen ? `Start ${chosen.name} assessment` : "Choose a role to start"}
      </button>
      {err && <p className="error-text">{err}</p>}
    </div>
  );
}
