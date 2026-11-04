import type { Answers, Assessment, Candidate, QuestionScore } from "./types";

/** Auto-score multiple-choice questions (all-or-nothing). Other types are left for evaluators. */
export function autoScores(assessment: Assessment, answers: Answers): Record<string, QuestionScore> {
  const out: Record<string, QuestionScore> = {};
  for (const q of assessment.questions) {
    if (q.type !== "mcq") continue;
    const picked = [...(answers[q.id]?.choice ?? [])].sort();
    const correct = [...q.correct].sort();
    const ok = picked.length === correct.length && picked.every((v, i) => v === correct[i]);
    out[q.id] = { score: ok ? q.points : 0, comment: "", auto: true };
  }
  return out;
}

export function totals(assessment: Assessment, c: Candidate) {
  const max = assessment.questions.reduce((s, q) => s + q.points, 0);
  let total = 0;
  let scored = 0;
  for (const q of assessment.questions) {
    const s = c.scores[q.id]?.score;
    if (typeof s === "number") {
      total += s;
      scored++;
    }
  }
  return { total, max, complete: scored === assessment.questions.length };
}
