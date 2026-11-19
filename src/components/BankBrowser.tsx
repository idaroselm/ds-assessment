"use client";
import { useMemo, useState } from "react";
import type { Question } from "@/lib/types";
import { Markdown } from "./Markdown";

export type BankTestQuestion = {
  question: Question;
  role: string; // "all" for core, otherwise a track id
  roleName: string;
  position: number;
  version: number;
  nVersions: number;
  councilIds: string[];
};

export type BankCouncilQuestion = {
  id: string;
  type: string;
  role: string;
  roleLabel: string;
  year: string;
  question: string;
  expectedAnswer: string;
  coveredBy: { id: string; title: string }[];
  experienceOnly: boolean;
};

const FORMAT: Record<Question["type"], string> = {
  mcq: "Multiple choice",
  sql: "SQL",
  python: "Python",
  written: "Written",
  dataset: "Dataset case",
};
const L = "ABCDEFGH";

function matches(text: string, q: string) {
  return !q || text.toLowerCase().includes(q.toLowerCase());
}

/** Scroll to an item once it's rendered (after a tab switch). */
function jump(id: string) {
  requestAnimationFrame(() => {
    const el = document.getElementById(id);
    if (!el) return;
    if (el instanceof HTMLDetailsElement) el.open = true;
    el.scrollIntoView({ behavior: "smooth", block: "start" });
    el.classList.add("flash");
    setTimeout(() => el.classList.remove("flash"), 1600);
  });
}

export function BankBrowser({
  council,
  test,
  tracks,
}: {
  council: BankCouncilQuestion[];
  test: BankTestQuestion[];
  tracks: { id: string; name: string }[];
}) {
  const [tab, setTab] = useState<"council" | "test">("council");
  const [role, setRole] = useState("any");
  const [search, setSearch] = useState("");
  const [coverage, setCoverage] = useState("any");
  const [format, setFormat] = useState("any");

  const councilShown = useMemo(
    () =>
      council.filter(
        (c) =>
          (role === "any" || c.role === role || c.role === "all") &&
          (coverage === "any" ||
            (coverage === "covered" && c.coveredBy.length > 0) ||
            (coverage === "not" && c.coveredBy.length === 0)) &&
          matches(`${c.question} ${c.expectedAnswer} ${c.type}`, search),
      ),
    [council, role, coverage, search],
  );
  const testShown = useMemo(
    () =>
      test.filter(
        (t) =>
          (role === "any" || t.role === role || t.role === "all") &&
          (format === "any" || t.question.type === format) &&
          (coverage === "any" ||
            (coverage === "covered" && t.councilIds.length > 0) ||
            (coverage === "not" && t.councilIds.length === 0)) &&
          matches(`${t.question.title} ${t.question.prompt} ${t.question.id}`, search),
      ),
    [test, role, format, coverage, search],
  );
  const councilById = useMemo(() => new Map(council.map((c) => [c.id, c])), [council]);
  const coveredCount = council.filter((c) => c.coveredBy.length > 0).length;

  const goToTest = (id: string) => {
    setTab("test");
    setRole("any");
    setFormat("any");
    setCoverage("any");
    setSearch("");
    jump(`q-${id}`);
  };
  const goToCouncil = (id: string) => {
    setTab("council");
    setRole("any");
    setCoverage("any");
    setSearch("");
    jump(id);
  };

  return (
    <div className="bank">
      <div className="tabs" role="tablist">
        <button role="tab" aria-selected={tab === "council"} className={tab === "council" ? "active" : ""} onClick={() => setTab("council")}>
          Council interview bank <span className="count">{council.length}</span>
        </button>
        <button role="tab" aria-selected={tab === "test"} className={tab === "test" ? "active" : ""} onClick={() => setTab("test")}>
          Assessment questions <span className="count">{test.length}</span>
        </button>
      </div>

      <div className="bank-filters">
        <label>
          <span className="label">Role</span>
          <select value={role} onChange={(e) => setRole(e.target.value)}>
            <option value="any">All roles</option>
            {tracks.map((t) => (
              <option key={t.id} value={t.id}>{t.name}</option>
            ))}
          </select>
        </label>
        {tab === "test" && (
          <label>
            <span className="label">Format</span>
            <select value={format} onChange={(e) => setFormat(e.target.value)}>
              <option value="any">Any format</option>
              {Object.entries(FORMAT).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </select>
          </label>
        )}
        <label>
          <span className="label">{tab === "council" ? "In the test?" : "Linked to council bank?"}</span>
          <select value={coverage} onChange={(e) => setCoverage(e.target.value)}>
            <option value="any">Any</option>
            <option value="covered">{tab === "council" ? "Covered by the test" : "Linked"}</option>
            <option value="not">{tab === "council" ? "Not covered" : "Not linked"}</option>
          </select>
        </label>
        <label className="grow">
          <span className="label">Search</span>
          <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="e.g. k-means, p-value, schema" />
        </label>
      </div>

      {tab === "council" ? (
        <>
          <p className="muted small">
            {councilShown.length} of {council.length} shown · {coveredCount} of {council.length} are covered by the test.
            Role filter also shows questions marked &ldquo;All roles&rdquo;.
          </p>
          <div className="bank-list">
            {councilShown.map((c) => (
              <details key={c.id} id={c.id} className="card bank-item">
                <summary>
                  <span className="bank-q">{c.question}</span>
                  <span className="bank-meta">
                    <span className="pill">{c.type}</span>
                    <span className="pill">{c.roleLabel}</span>
                    {c.year && <span className="pill">{c.year}</span>}
                    {c.coveredBy.length > 0 ? (
                      <span className="pill scored">In the test ×{c.coveredBy.length}</span>
                    ) : c.experienceOnly ? (
                      <span className="pill">Live interview</span>
                    ) : (
                      <span className="pill expired">Not covered</span>
                    )}
                  </span>
                </summary>
                <p className="label">Expected answer</p>
                <p className="bank-answer">{c.expectedAnswer || <span className="muted">No expected answer in the sheet.</span>}</p>
                {c.coveredBy.length > 0 && (
                  <>
                    <p className="label">Covered in the test by</p>
                    <ul className="bank-links">
                      {c.coveredBy.map((t) => (
                        <li key={t.id}>
                          <button className="linkish" onClick={() => goToTest(t.id)}>{t.title}</button>{" "}
                          <code>{t.id}</code>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
                {c.experienceOnly && (
                  <p className="muted small">Asks about the candidate&apos;s own experience, so it&apos;s better asked in a live interview than graded in the test.</p>
                )}
              </details>
            ))}
          </div>
        </>
      ) : (
        <>
          <p className="muted small">
            {testShown.length} of {test.length} shown. Each candidate gets one version per position. Role filter also shows the core questions everyone answers.
          </p>
          <div className="bank-list">
            {testShown.map((t) => {
              const q = t.question;
              return (
                <details key={q.id} id={`q-${q.id}`} className="card bank-item">
                  <summary>
                    <span className="bank-q">{q.title}</span>
                    <span className="bank-meta">
                      <span className="pill">{t.roleName}</span>
                      <span className="pill">Position {t.position} · version {t.version} of {t.nVersions}</span>
                      <span className="pill">{FORMAT[q.type]}</span>
                      <span className="pill">{q.points} pts</span>
                      {t.councilIds.length > 0 && <span className="pill scored">From council bank topics</span>}
                    </span>
                  </summary>
                  <Markdown text={q.prompt} />
                  {q.type === "mcq" && (
                    <ul className="mcq-review">
                      {q.options.map((o, i) => (
                        <li key={i} className={q.correct.includes(i) ? "correct" : ""}>
                          <span className="mark">{L[i]}</span>
                          {o}
                          {q.correct.includes(i) && <span className="tag">correct</span>}
                        </li>
                      ))}
                      {q.explanation && <p className="muted small">{q.explanation}</p>}
                    </ul>
                  )}
                  {q.type === "sql" && <pre className="schema"><strong>Tables</strong>{"\n"}{q.schemaDescription}</pre>}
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
                  {t.councilIds.length > 0 && (
                    <>
                      <p className="label">Related council bank questions</p>
                      <ul className="bank-links">
                        {t.councilIds.map((id) => (
                          <li key={id}>
                            <button className="linkish" onClick={() => goToCouncil(id)}>{councilById.get(id)?.question ?? id}</button>
                          </li>
                        ))}
                      </ul>
                    </>
                  )}
                  <p className="muted small">ID <code>{q.id}</code></p>
                </details>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
