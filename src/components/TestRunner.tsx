"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { Answer, Answers, PublicQuestion, QuestionActivity } from "@/lib/types";
import { saveAnswers, submitAttempt } from "@/app/t/[token]/actions";
import { CodeCell } from "./CodeCell";
import { Markdown } from "./Markdown";
import { warmPython } from "./runners";

type Props = {
  token: string;
  title: string;
  candidateName: string;
  questions: PublicQuestion[];
  /** Questions [0, coreCount) are the shared core; the rest are the role section. */
  coreCount: number;
  roleName: string;
  initialAnswers: Answers;
  initialTabSwitches: number;
  initialActivity?: Record<string, QuestionActivity>;
  deadlineIso: string;
  serverNowIso: string;
};

type SaveState = { kind: "idle" | "saving" | "saved" | "error"; at?: string };

const SAVE_DEBOUNCE_MS = 1200;

function isAnswered(q: PublicQuestion, a: Answer | undefined) {
  if (!a) return false;
  if (q.type === "mcq") return (a.choice?.length ?? 0) > 0;
  if (q.type === "written") return !!a.writeup?.trim();
  const codeChanged = !!a.code && a.code.trim() !== q.starter.trim();
  if (q.type === "dataset") return codeChanged || !!a.writeup?.trim();
  return codeChanged;
}

function formatClock(ms: number) {
  const t = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  const s = t % 60;
  return (h ? `${h}:` : "") + `${String(m).padStart(h ? 2 : 1, "0")}:${String(s).padStart(2, "0")}`;
}

export function TestRunner(p: Props) {
  const router = useRouter();
  const [answers, setAnswers] = useState<Answers>(() => {
    // Seed code questions with starter code the first time.
    const a: Answers = { ...p.initialAnswers };
    for (const q of p.questions) if ("starter" in q && a[q.id]?.code === undefined) a[q.id] = { ...a[q.id], code: q.starter };
    return a;
  });
  const [current, setCurrent] = useState(0);
  const [save, setSave] = useState<SaveState>({ kind: "idle" });
  const [submitting, setSubmitting] = useState(false);
  const [closed, setClosed] = useState(false);

  // Clock, corrected for skew between this computer and the server.
  const skew = useMemo(() => new Date(p.serverNowIso).getTime() - Date.now(), [p.serverNowIso]);
  const deadline = new Date(p.deadlineIso).getTime();
  const [now, setNow] = useState(() => Date.now() + skew);
  const remaining = deadline - now;

  const answersRef = useRef(answers);
  answersRef.current = answers;
  const dirty = useRef(false);
  const tabSwitches = useRef(p.initialTabSwitches);
  // Time on each question and copy/paste counts (evaluators see these next to each answer).
  const activity = useRef<Record<string, QuestionActivity>>(structuredClone(p.initialActivity ?? {}));
  const currentId = useRef<string>(p.questions[0]?.id ?? "");
  const act = (qid: string) => (activity.current[qid] ??= { ms: 0, pastes: 0, pastedChars: 0, copies: 0 });
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const flush = useCallback(async () => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    if (!dirty.current) return;
    dirty.current = false;
    setSave({ kind: "saving" });
    const r = await saveAnswers(p.token, answersRef.current, tabSwitches.current, activity.current);
    if (r.ok) setSave({ kind: "saved", at: r.savedAt });
    else if (r.reason === "closed") setClosed(true);
    else {
      dirty.current = true; // retry on next change or tick
      setSave({ kind: "error" });
    }
  }, [p.token]);

  const update = useCallback(
    (qid: string, patch: Partial<Answer>) => {
      setAnswers((prev) => ({ ...prev, [qid]: { ...prev[qid], ...patch } }));
      dirty.current = true;
      if (saveTimer.current) clearTimeout(saveTimer.current);
      saveTimer.current = setTimeout(flush, SAVE_DEBOUNCE_MS);
    },
    [flush],
  );

  const doSubmit = useCallback(
    async (auto: boolean) => {
      setSubmitting(true);
      if (saveTimer.current) clearTimeout(saveTimer.current);
      const r = await submitAttempt(p.token, answersRef.current, tabSwitches.current, auto, activity.current);
      if (!r.ok && r.reason === "error") {
        setSubmitting(false);
        alert("We couldn't submit. Check your connection and try again. Your answers are still saved on this page.");
        return;
      }
      dirty.current = false;
      router.refresh();
    },
    [p.token, router],
  );

  // Tick the clock; auto-submit at zero; retry failed saves.
  useEffect(() => {
    let ticks = 0;
    const id = setInterval(() => {
      const t = Date.now() + skew;
      setNow(t);
      // Count time on the current question only while the page is visible; save it every 30 s.
      if (document.visibilityState === "visible" && currentId.current) act(currentId.current).ms += 1000;
      if (++ticks % 30 === 0) {
        dirty.current = true;
        flush();
      }
      if (t >= deadline && !submitting) {
        clearInterval(id);
        doSubmit(true);
      }
    }, 1000);
    const retry = setInterval(() => dirty.current && flush(), 15_000);
    return () => {
      clearInterval(id);
      clearInterval(retry);
    };
  }, [deadline, skew, doSubmit, flush, submitting]);

  useEffect(() => {
    warmPython();
    const onVis = () => {
      if (document.visibilityState === "hidden") {
        tabSwitches.current += 1;
        dirty.current = true;
        flush();
      }
    };
    const onUnload = (e: BeforeUnloadEvent) => {
      if (dirty.current) {
        flush();
        e.preventDefault();
      }
    };
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("beforeunload", onUnload);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("beforeunload", onUnload);
    };
  }, [flush]);

  useEffect(() => {
    if (closed) router.refresh();
  }, [closed, router]);

  const q = p.questions[current];
  currentId.current = q.id;
  const a = answers[q.id] ?? {};
  const answeredCount = p.questions.filter((qq) => isAnswered(qq, answers[qq.id])).length;
  const lowTime = remaining < 5 * 60_000;

  return (
    <div className="runner">
      <header className="runner-top">
        <div className="runner-title">
          <strong>{p.title}</strong>
          <span className="muted small">{p.candidateName} · {p.roleName}</span>
        </div>
        <div className={`clock ${lowTime ? "low" : ""}`} role="timer" aria-live={lowTime ? "polite" : "off"}>
          {formatClock(remaining)}
          <span className="small"> left</span>
        </div>
        <div className="savestate small">
          {save.kind === "saving" && "Saving…"}
          {save.kind === "saved" && `Saved ${new Date(save.at!).toLocaleTimeString()}`}
          {save.kind === "error" && <span className="error-text">Not saved. Retrying…</span>}
        </div>
        <button
          className="btn"
          disabled={submitting}
          onClick={() => {
            const missing = p.questions.length - answeredCount;
            const msg = missing
              ? `You have ${missing} unanswered question${missing > 1 ? "s" : ""}. Submit anyway? You won't be able to make changes afterwards.`
              : "Submit your assessment? You won't be able to make changes afterwards.";
            if (confirm(msg)) doSubmit(false);
          }}
        >
          {submitting ? "Submitting…" : "Submit"}
        </button>
      </header>

      <div className="runner-body">
        <nav className="qnav" aria-label="Questions">
          <p className="muted small">{answeredCount}/{p.questions.length} answered</p>
          <ol>
            {p.questions.map((qq, i) => (
              <li key={qq.id}>
                {(i === 0 || i === p.coreCount) && (
                  <p className="qnav-section">{i === 0 ? "Core (all roles)" : p.roleName}</p>
                )}
                <button className={`qnav-item ${i === current ? "active" : ""}`} onClick={() => { flush(); setCurrent(i); }}>
                  <span className={`dot ${isAnswered(qq, answers[qq.id]) ? "done" : ""}`} aria-hidden />
                  <span className="qnav-label">{i + 1}. {qq.title}</span>
                  <span className="pts">{qq.points}</span>
                </button>
              </li>
            ))}
          </ol>
        </nav>

        <main
          className="question"
          onPasteCapture={(e) => {
            const a = act(q.id);
            a.pastes += 1;
            a.pastedChars += e.clipboardData.getData("text").length;
            dirty.current = true;
          }}
          onCopyCapture={() => {
            act(q.id).copies += 1;
            dirty.current = true;
          }}
        >
          <p className="eyebrow">
            {current < p.coreCount ? "Core" : p.roleName} · Question {current + 1} of {p.questions.length} · {q.points} pts ·{" "}
            {{ mcq: "Multiple choice", python: "Python", sql: "SQL", dataset: "Applied analysis", written: "Written response" }[q.type]}
          </p>
          <h2>{q.title}</h2>
          <Markdown text={q.prompt} />

          {q.type === "mcq" && (
            <fieldset className="options">
              <legend className="muted small">{q.multiple ? "Select all that apply." : "Select one answer."}</legend>
              {/* Options are shown in this candidate's shuffled order; answers store the original index. */}
              {q.order.map((i) => {
                const opt = q.options[i];
                const multi = q.multiple;
                const checked = a.choice?.includes(i) ?? false;
                return (
                  <label key={i} className={`option ${checked ? "checked" : ""}`}>
                    <input
                      type={multi ? "checkbox" : "radio"}
                      name={q.id}
                      checked={checked}
                      onChange={() => {
                        const cur = a.choice ?? [];
                        const next = multi ? (checked ? cur.filter((c) => c !== i) : [...cur, i]) : [i];
                        update(q.id, { choice: next });
                      }}
                    />
                    <span>{opt}</span>
                  </label>
                );
              })}
            </fieldset>
          )}

          {q.type === "sql" && (
            <>
              <pre className="schema"><strong>Tables</strong>{"\n"}{q.schemaDescription}</pre>
              <CodeCell
                key={q.id}
                language="sql"
                value={a.code ?? ""}
                setupSql={q.setupSql}
                initialOutput={a.lastOutput}
                onChange={(v) => update(q.id, { code: v })}
                onOutput={(o) => update(q.id, { lastOutput: o })}
              />
            </>
          )}

          {q.type === "python" && (
            <CodeCell
              key={q.id}
              language="python"
              value={a.code ?? ""}
              tests={q.tests}
              initialOutput={a.lastOutput}
              onChange={(v) => update(q.id, { code: v })}
              onOutput={(o) => update(q.id, { lastOutput: o })}
            />
          )}

          {q.type === "written" && (
            <label className="writeup">
              <span className="label">Your answer</span>
              <textarea
                rows={14}
                value={a.writeup ?? ""}
                onChange={(e) => update(q.id, { writeup: e.target.value })}
              />
              <span className="muted small">
                {(a.writeup ?? "").trim().split(/\s+/).filter(Boolean).length} words · suggested length {q.lengthHint}
              </span>
            </label>
          )}

          {q.type === "dataset" && (
            <>
              <p>
                <a className="btn secondary small" href={q.datasetUrl} download={q.datasetFilename}>
                  Download {q.datasetFilename}
                </a>{" "}
                <span className="muted small">You can also work locally and paste your code here, but please include it.</span>
              </p>
              <CodeCell
                key={q.id}
                language="python"
                value={a.code ?? ""}
                files={[{ name: q.datasetFilename, url: q.datasetUrl }]}
                initialOutput={a.lastOutput}
                onChange={(v) => update(q.id, { code: v })}
                onOutput={(o) => update(q.id, { lastOutput: o })}
              />
              <label className="writeup">
                <span className="label">{q.writeupPrompt}</span>
                <textarea
                  rows={12}
                  value={a.writeup ?? ""}
                  onChange={(e) => update(q.id, { writeup: e.target.value })}
                />
                <span className="muted small">{(a.writeup ?? "").trim().split(/\s+/).filter(Boolean).length} words</span>
              </label>
            </>
          )}

          <div className="pager">
            <button className="btn secondary" disabled={current === 0} onClick={() => { flush(); setCurrent(current - 1); }}>
              ← Previous
            </button>
            {current < p.questions.length - 1 && (
              <button className="btn secondary" onClick={() => { flush(); setCurrent(current + 1); }}>
                Next →
              </button>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
