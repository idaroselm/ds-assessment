"use client";
import { useActionState, useEffect, useRef, useState } from "react";
import { createCandidate, type CreateState } from "@/app/admin/actions";
import { CopyButton } from "./CopyButton";

function defaultExpiry() {
  const d = new Date(Date.now() + 7 * 864e5);
  d.setHours(23, 59, 0, 0);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function CreateCandidateForm({ baseUrl, defaultMinutes }: { baseUrl: string; defaultMinutes: number }) {
  const [state, action, pending] = useActionState<CreateState, FormData>(createCandidate, {});
  const formRef = useRef<HTMLFormElement>(null);
  const [tz, setTz] = useState(0);
  useEffect(() => setTz(new Date().getTimezoneOffset()), []);
  useEffect(() => {
    if (state.created) formRef.current?.reset();
  }, [state.created]);
  const link = state.created ? `${baseUrl}/t/${state.created.token}` : "";

  return (
    <section className="card">
      <h2>New candidate link</h2>
      <form ref={formRef} action={action} className="grid-form">
        <label><span className="label">Name *</span><input name="name" required /></label>
        <label><span className="label">Email</span><input name="email" type="email" /></label>
        <label><span className="label">Time limit (min)</span><input name="minutes" type="number" min={5} max={600} defaultValue={defaultMinutes} /></label>
        <label><span className="label">Start by (test ends then)</span><input name="expires" type="datetime-local" defaultValue={defaultExpiry()} required /></label>
        <input type="hidden" name="tzOffset" value={tz} />
        <button className="btn" disabled={pending}>{pending ? "Creating…" : "Create link"}</button>
      </form>
      {state.error && <p className="error-text">{state.error}</p>}
      {state.created && (
        <div className="created">
          <p>Link for <strong>{state.created.name}</strong>. Send it to them directly; anyone with the link can take the test.</p>
          <div className="linkrow"><code>{link}</code><CopyButton text={link} /></div>
        </div>
      )}
    </section>
  );
}
