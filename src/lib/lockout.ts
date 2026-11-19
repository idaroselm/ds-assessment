import "server-only";
import { headers } from "next/headers";
import { db, type LoginState } from "./store";

/**
 * Sign-in lockout for the shared evaluator password.
 * - Per address: 5 wrong passwords within 15 minutes locks that address for 15 minutes.
 * - Overall: 30 wrong passwords within 15 minutes (from anywhere) locks sign-in for everyone for
 *   15 minutes, so spreading guesses over many addresses doesn't help.
 * If the login_attempts table doesn't exist yet, sign-in still works (without lockout) and the
 * dashboard shows a warning; see supabase/002_login_attempts.sql.
 */
const WINDOW_MS = 15 * 60_000;
const LOCK_MS = 15 * 60_000;
const LIMITS: Record<string, number> = { ip: 5, global: 30 };

async function clientKey() {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
  return `ip:${ip}`;
}

const limitFor = (key: string) => (key === "global" ? LIMITS.global : LIMITS.ip);

/** Minutes until sign-in is allowed again, or 0 if not locked. Fails open if storage is unavailable. */
export async function lockedForMinutes(): Promise<number> {
  try {
    const now = Date.now();
    let until = 0;
    for (const key of [await clientKey(), "global"]) {
      const s = await db().getLogin(key);
      if (s?.locked_until) until = Math.max(until, new Date(s.locked_until).getTime());
    }
    return until > now ? Math.ceil((until - now) / 60_000) : 0;
  } catch (e) {
    console.error("Sign-in lockout unavailable:", (e as Error).message);
    return 0;
  }
}

export async function recordFailure() {
  try {
    const now = Date.now();
    for (const key of [await clientKey(), "global"]) {
      const prev = await db().getLogin(key);
      const fresh = !prev || now - new Date(prev.window_start).getTime() > WINDOW_MS;
      const state: LoginState = fresh
        ? { key, failures: 1, window_start: new Date(now).toISOString(), locked_until: null }
        : { ...prev!, failures: prev!.failures + 1 };
      if (state.failures >= limitFor(key)) state.locked_until = new Date(now + LOCK_MS).toISOString();
      await db().putLogin(state);
    }
  } catch (e) {
    console.error("Sign-in lockout unavailable:", (e as Error).message);
  }
}

export async function recordSuccess() {
  try {
    await db().putLogin({ key: await clientKey(), failures: 0, window_start: new Date().toISOString(), locked_until: null });
  } catch {
    /* lockout storage unavailable; nothing to reset */
  }
}

/** Dashboard health check: is the lockout table set up, and is the password long enough? */
export async function securityWarnings(): Promise<string[]> {
  const warnings: string[] = [];
  try {
    await db().getLogin("global");
  } catch {
    warnings.push(
      "Sign-in lockout isn't active yet: the login_attempts table is missing. In Supabase, run supabase/002_login_attempts.sql (SQL Editor → New query → paste → Run).",
    );
  }
  if ((process.env.ADMIN_PASSWORD ?? "").length < 16) {
    warnings.push(
      "The team password is shorter than 16 characters. Anyone who guesses it sees every answer key. Set a long random ADMIN_PASSWORD in Vercel (Settings → Environment Variables), then redeploy.",
    );
  }
  return warnings;
}
