"use client";
import { useActionState } from "react";
import { login } from "../actions";

export default function LoginPage() {
  const [state, action, pending] = useActionState(login, null);
  return (
    <main className="narrow login">
      <h1>Evaluator sign-in</h1>
      <form action={action} className="stack">
        <label>
          <span className="label">Team password</span>
          <input type="password" name="password" autoFocus required autoComplete="current-password" />
        </label>
        {state?.error && <p className="error-text">{state.error}</p>}
        <button className="btn" disabled={pending}>{pending ? "Signing in…" : "Sign in"}</button>
      </form>
    </main>
  );
}
