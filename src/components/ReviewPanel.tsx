"use client";
import { useState } from "react";
import type { Answers, Question, QuestionActivity, QuestionScore } from "@/lib/types";
import { saveScores } from "@/app/admin/actions";
import { CodeCell } from "./CodeCell";
import { Markdown } from "./Markdown";

type Props = {
  candidateId: string;
  questions: Question[];
  coreCount: number;
  roleName: string;
  answers: Answers;
  activity?: Record<string, QuestionActivity>;
  scores: Record<string, QuestionScore>;
  overall: string;
  scoredBy: string;
  scoredAt: string | null;
};

export function ReviewPanel(p: Props) {
  const [scores, setScores] = useState(() =>
    Object.fromEntries(p.questions.map((q) => [q.id, { score: p.scores[q.id]?.score ?? null, comment: p.scores[q.id]?.comment ?? "" }])),
  );
  const [overall, setOverall] = useState(p.overall);
  const [scoredBy, setScoredBy] = useState(p.scoredBy);
  const [msg, setMsg] = useState<string | null>(p.scoredAt ? `Last saved ${new Date(p.scoredAt).toLocaleString()}` : null);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);

  const total = p.questions.reduce((s, q) => s + (scores[q.id].score ?? 0), 0);
  const max = p.questions.reduce((s, q) => s + q.points, 0);
  const coreTotal = p.questions.slice(0, p.coreCount).reduce((s, q) => s + (scores[q.id].score ?? 0), 0);
  const set = (qid: string, patch: Partial<{ score: number | null; comment: string }>) => {
    setScores((s) => ({ ...s, [qid]: { ...s[qid], ...patch } }));
    setDirty(true);
  };

  async function onSave() {
    setSaving(true);
    const r = await saveScores(p.candidateId, { scores, overall, scoredBy });
    setSaving(false);
    if (r.ok) {
      setDirty(false);
      setMsg(`Saved ${new Date().toLocaleTimeString()}`);
    } else setMsg(r.error);
  }

  return (
    <div className="review">
      {p.questions.map((q, i) => {
        const a = p.answers[q.id] ?? {};
        const sc = scores[q.id];
        return (
          <div key={q.id}>
          {(i === 0 || i === p.coreCount) && (
            <h2 className="review-section">{i === 0 ? "Core section (all roles)" : `Role section: ${p.roleName}`}</h2>
          )}
          <section className="card review-q">
            <header className="review-q-head">
              <h2>{i + 1}. {q.title}</h2>
              <span className="muted">{q.points} pts</span>
            </header>
            <ActivityLine a={p.activity?.[q.id]} type={q.type} />
            <details>
              <summary>Question prompt</summary>
              <Markdown text={q.prompt} />
            </details>

            {q.type === "mcq" && (
              <ul className="mcq-review">
                {q.options.map((opt, j) => {
                  const picked = a.choice?.includes(j);
                  const correct = q.correct.includes(j);
                  return (
                    <li key={j} className={`${picked ? "picked" : ""} ${correct ? "correct" : ""}`}>
                      <span className="mark">{picked ? (correct ? "✓" : "✗") : correct ? "○" : ""}</span>
                      {opt}
                      {correct && <span className="tag">correct</span>}
                      {picked && <span className="tag">chosen</span>}
                    </li>
                  );
                })}
                {!a.choice?.length && <li className="muted">No answer</li>}
                {q.explanation && <p className="muted small">{q.explanation}</p>}
              </ul>
            )}

            {(q.type === "python" || q.type === "sql" || q.type === "dataset") && (
              <>
                <p className="label">Candidate code (output shown is from their last run; click Run to re-execute)</p>
                <CodeCell
                  language={q.type === "sql" ? "sql" : "python"}
                  value={a.code ?? "(no code submitted)"}
                  readOnly
                  allowExtra={q.type !== "sql"}
                  initialOutput={a.lastOutput}
                  setupSql={q.type === "sql" ? q.setupSql : undefined}
                  tests={q.type === "python" ? q.tests : undefined}
                  files={q.type === "dataset" ? [{ name: q.datasetFilename, url: q.datasetUrl }] : undefined}
                />
              </>
            )}

            {(q.type === "dataset" || q.type === "written") && (
              <>
                <p className="label">{q.type === "written" ? "Answer" : "Write-up"} ({(a.writeup ?? "").trim().split(/\s+/).filter(Boolean).length} words)</p>
                <blockquote className="writeup-view">{a.writeup?.trim() || <span className="muted">No write-up submitted</span>}</blockquote>
              </>
            )}

            {q.type !== "mcq" && (
              <div className="rubric">
                <p className="label">Rubric</p>
                <ul>{q.rubric.map((r) => <li key={r.criterion}><span>{r.criterion}</span><strong>{r.points}</strong></li>)}</ul>
              </div>
            )}
            {q.reference && (
              <details className="reference">
                <summary>Evaluator notes and reference</summary>
                <pre>{q.reference}</pre>
              </details>
            )}

            <div className="score-row">
              <label>
                <span className="label">Score</span>
                <span className="score-input">
                  <input
                    type="number"
                    min={0}
                    max={q.points}
                    step={0.5}
                    value={sc.score ?? ""}
                    onChange={(e) => set(q.id, { score: e.target.value === "" ? null : Number(e.target.value) })}
                  />
                  / {q.points}
                </span>
                {p.scores[q.id]?.auto && sc.score === p.scores[q.id].score && <span className="muted small">auto-graded</span>}
              </label>
              <label className="grow">
                <span className="label">Feedback for this question</span>
                <textarea rows={2} value={sc.comment} onChange={(e) => set(q.id, { comment: e.target.value })} />
              </label>
            </div>
          </section>
          </div>
        );
      })}

      <section className="card sticky-save">
        <div className="score-row">
          <div className="total">
            <span className="label">Total</span><strong>{total}</strong> / {max}
            <div className="muted small">Core {coreTotal} · Role {total - coreTotal}</div>
          </div>
          <label className="grow">
            <span className="label">Overall feedback</span>
            <textarea rows={3} value={overall} onChange={(e) => { setOverall(e.target.value); setDirty(true); }} />
          </label>
          <label>
            <span className="label">Scored by</span>
            <input value={scoredBy} onChange={(e) => { setScoredBy(e.target.value); setDirty(true); }} placeholder="Your name" />
          </label>
          <div className="save-col">
            <button className="btn" onClick={onSave} disabled={saving}>{saving ? "Saving…" : "Save scores"}</button>
            <span className="muted small">{dirty ? "Unsaved changes" : msg}</span>
          </div>
        </div>
      </section>
    </div>
  );
}

function fmtTime(ms: number) {
  const m = Math.floor(ms / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  return m ? `${m}m ${s}s` : `${s}s`;
}

/** Time on the question and copy/paste activity: things to ask the candidate about, not proof of anything. */
function ActivityLine({ a, type }: { a?: QuestionActivity; type: Question["type"] }) {
  if (!a) return <p className="activity muted small">No activity recorded (started before activity tracking).</p>;
  const bigPaste = type !== "mcq" && a.pastedChars >= 300;
  return (
    <p className={`activity small ${bigPaste ? "flagged" : "muted"}`}>
      Time on question {fmtTime(a.ms)}
      {" · "}
      {a.pastes ? `pasted ${a.pastes}× (${a.pastedChars.toLocaleString()} characters)` : "no pastes"}
      {" · "}
      {a.copies ? `copied ${a.copies}×` : "no copies"}
      {bigPaste && " · large paste: worth asking about"}
    </p>
  );
}
