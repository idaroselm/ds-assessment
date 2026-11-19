"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { checkPassword, endSession, requireAdmin, startSession } from "@/lib/auth";
import { lockedForMinutes, recordFailure, recordSuccess } from "@/lib/lockout";
import { db, newCandidate } from "@/lib/store";
import { ASSESSMENT, questionsForCandidate } from "@/lib/assessment";
import type { QuestionScore } from "@/lib/types";

export async function login(_: unknown, form: FormData) {
  const pw = String(form.get("password") ?? "");
  // Small fixed delay to slow down password guessing, plus a lockout after repeated failures.
  await new Promise((r) => setTimeout(r, 400));
  const locked = await lockedForMinutes();
  if (locked) return { error: `Too many incorrect attempts. Try again in ${locked} minute${locked === 1 ? "" : "s"}.` };
  if (!checkPassword(pw)) {
    await recordFailure();
    return { error: "Incorrect password." };
  }
  await recordSuccess();
  await startSession();
  redirect("/admin");
}

export async function logout() {
  await endSession();
  redirect("/admin/login");
}

export type CreateState = { error?: string; created?: { name: string; token: string } };

export async function createCandidate(_: CreateState, form: FormData): Promise<CreateState> {
  await requireAdmin();
  const name = String(form.get("name") ?? "").trim();
  const email = String(form.get("email") ?? "").trim() || null;
  const minutes = Number(form.get("minutes") || ASSESSMENT.defaultTimeLimitMinutes);
  const expires = String(form.get("expires") ?? "");
  const tzOffset = Number(form.get("tzOffset") ?? 0); // browser's getTimezoneOffset(), minutes
  if (!name) return { error: "Name is required." };
  if (!Number.isFinite(minutes) || minutes < 5 || minutes > 600) return { error: "Time limit must be between 5 and 600 minutes." };
  // <input type="datetime-local"> has no timezone; interpret it in the evaluator's browser timezone.
  const expiresAt = new Date(new Date(expires + "Z").getTime() + tzOffset * 60_000);
  if (isNaN(expiresAt.getTime()) || expiresAt.getTime() < Date.now()) return { error: "Expiry must be a future date and time." };
  const c = await db().insert(newCandidate({ name, email, timeLimitMinutes: Math.round(minutes), expiresAt }));
  revalidatePath("/admin");
  return { created: { name: c.name, token: c.token } };
}

export async function revokeLink(id: string) {
  await requireAdmin();
  const c = await db().getById(id);
  if (!c || c.started_at) return;
  await db().update(id, { expires_at: new Date().toISOString() });
  revalidatePath("/admin");
}

export async function saveScores(
  id: string,
  input: { scores: Record<string, { score: number | null; comment: string }>; overall: string; scoredBy: string },
) {
  await requireAdmin();
  const c = await db().getById(id);
  if (!c) return { ok: false as const, error: "Candidate not found." };
  const scores: Record<string, QuestionScore> = {};
  for (const q of questionsForCandidate(c)) {
    const s = input.scores[q.id];
    if (!s) continue;
    const n = s.score === null || Number.isNaN(Number(s.score)) ? null : Math.min(q.points, Math.max(0, Number(s.score)));
    const prev = c.scores[q.id];
    // Keep the "auto" flag only if an evaluator didn't change an auto-graded score.
    const auto = !!prev?.auto && prev.score === n && !s.comment;
    scores[q.id] = { score: n, comment: String(s.comment ?? "").slice(0, 5000), ...(auto ? { auto: true } : {}) };
  }
  await db().update(id, {
    scores,
    overall_feedback: input.overall.slice(0, 10_000),
    scored_by: input.scoredBy.slice(0, 200) || null,
    scored_at: new Date().toISOString(),
  });
  revalidatePath(`/admin/c/${id}`);
  revalidatePath("/admin");
  return { ok: true as const };
}
