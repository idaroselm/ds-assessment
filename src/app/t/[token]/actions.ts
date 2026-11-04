"use server";
import { db } from "@/lib/store";
import { finalize, finalizeIfTimedOut, sanitizeAnswers, withinWindow } from "@/lib/attempt";
import { revalidatePath } from "next/cache";
import { trackFor } from "@/lib/assessment";

type Result = { ok: true; savedAt: string } | { ok: false; reason: "not_found" | "closed" | "error"; message?: string };

async function load(token: string) {
  if (typeof token !== "string" || token.length > 100) return null;
  return db().getByToken(token);
}

export async function startAttempt(token: string, role: string): Promise<Result> {
  const c = await load(token);
  if (!c) return { ok: false, reason: "not_found" };
  if (c.started_at) return { ok: true, savedAt: c.started_at };
  if (Date.now() > new Date(c.expires_at).getTime()) return { ok: false, reason: "closed" };
  if (!trackFor(role)) return { ok: false, reason: "error", message: "Please choose a role." };
  const now = new Date().toISOString();
  // The role is locked in together with the start time.
  await db().update(c.id, { started_at: now, meta: { ...c.meta, role } });
  revalidatePath(`/t/${token}`);
  return { ok: true, savedAt: now };
}

export async function saveAnswers(token: string, answers: unknown, tabSwitches: number): Promise<Result> {
  try {
    const c = await load(token);
    if (!c) return { ok: false, reason: "not_found" };
    if (!withinWindow(c)) {
      await finalizeIfTimedOut(c);
      return { ok: false, reason: "closed" };
    }
    const savedAt = new Date().toISOString();
    await db().update(c.id, {
      answers: sanitizeAnswers(answers, c),
      meta: { ...c.meta, tabSwitches: Math.max(c.meta.tabSwitches ?? 0, Number(tabSwitches) || 0), lastSavedAt: savedAt },
    });
    return { ok: true, savedAt };
  } catch (e) {
    return { ok: false, reason: "error", message: (e as Error).message };
  }
}

export async function submitAttempt(token: string, answers: unknown, tabSwitches: number, auto = false): Promise<Result> {
  try {
    const c = await load(token);
    if (!c) return { ok: false, reason: "not_found" };
    if (!withinWindow(c)) {
      await finalizeIfTimedOut(c);
      return { ok: false, reason: "closed" };
    }
    const updated = await finalize(c, sanitizeAnswers(answers, c), { auto, tabSwitches: Number(tabSwitches) || 0 });
    revalidatePath(`/t/${token}`);
    return { ok: true, savedAt: updated.submitted_at! };
  } catch (e) {
    return { ok: false, reason: "error", message: (e as Error).message };
  }
}
