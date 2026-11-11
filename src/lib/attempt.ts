import "server-only";
import { questionsForCandidate } from "./assessment";
import { db } from "./store";
import { autoScores } from "./scoring";
import { deadline, GRACE_MS } from "./timing";
import type { Answers, Candidate } from "./types";

const MAX_TEXT = 50_000;
const MAX_OUTPUT = 20_000;

/** Keep only known question ids and well-formed, size-capped fields. */
export function sanitizeAnswers(raw: unknown, c: Candidate): Answers {
  const out: Answers = {};
  if (!raw || typeof raw !== "object") return out;
  for (const q of questionsForCandidate(c)) {
    const a = (raw as Record<string, unknown>)[q.id] as Record<string, unknown> | undefined;
    if (!a || typeof a !== "object") continue;
    const clean: Answers[string] = {};
    if (q.type === "mcq" && Array.isArray(a.choice)) {
      clean.choice = [...new Set(a.choice.filter((n): n is number => Number.isInteger(n) && n >= 0 && n < q.options.length))];
    }
    const hasCode = q.type === "python" || q.type === "sql" || q.type === "dataset";
    if (hasCode && typeof a.code === "string") clean.code = a.code.slice(0, MAX_TEXT);
    if (hasCode && typeof a.lastOutput === "string") clean.lastOutput = a.lastOutput.slice(0, MAX_OUTPUT);
    if ((q.type === "dataset" || q.type === "written") && typeof a.writeup === "string") clean.writeup = a.writeup.slice(0, MAX_TEXT);
    out[q.id] = clean;
  }
  return out;
}

export async function finalize(c: Candidate, answers: Answers, opts: { auto: boolean; tabSwitches?: number }) {
  const end = deadline(c)!;
  const submittedAt = opts.auto ? end : new Date(Math.min(Date.now(), end.getTime()));
  return db().update(c.id, {
    answers,
    submitted_at: submittedAt.toISOString(),
    scores: { ...autoScores(questionsForCandidate(c), answers), ...manualOnly(c) },
    meta: {
      ...c.meta,
      autoSubmitted: opts.auto,
      tabSwitches: Math.max(c.meta.tabSwitches ?? 0, opts.tabSwitches ?? 0),
      lastSavedAt: new Date().toISOString(),
    },
  });
}

/** Preserve any scores an evaluator already entered (non-auto). */
function manualOnly(c: Candidate) {
  return Object.fromEntries(Object.entries(c.scores).filter(([, s]) => !s.auto));
}

/** If the time ran out and the candidate never clicked Submit, lock in what was saved. */
export async function finalizeIfTimedOut(c: Candidate) {
  if (c.submitted_at || !c.started_at) return c;
  if (Date.now() <= deadline(c)!.getTime()) return c;
  return finalize(c, c.answers, { auto: true });
}

export function withinWindow(c: Candidate) {
  return !!c.started_at && !c.submitted_at && Date.now() <= deadline(c)!.getTime() + GRACE_MS;
}
