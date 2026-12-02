import Link from "next/link";
import { notFound } from "next/navigation";
import type { CSSProperties } from "react";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/store";
import { ASSESSMENT, questionsForCandidate, roleLabel } from "@/lib/assessment";
import { finalizeIfTimedOut } from "@/lib/attempt";
import { toHtml } from "@/components/Markdown";
import { ReportToolbar } from "@/components/ReportToolbar";
import type { Answer, Question } from "@/lib/types";

export const dynamic = "force-dynamic";

/*
 * Candidate-facing results report, written to be pasted into an email or saved as a PDF.
 * Everything inside #report uses inline styles and fixed light colors, because email clients drop
 * stylesheets and classes when HTML is pasted in. Evaluator-only material (rubrics, reference
 * solutions, activity data) is never shown here.
 */

const C = { text: "#1c1d1f", muted: "#6b6f76", border: "#e3e3df", soft: "#f6f6f3", good: "#1f7a4d", goodSoft: "#e5f4ec", bad: "#b3261e", badSoft: "#fbeceb", accent: "#2f5bd3" };
const FONT = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';
const MONO = 'ui-monospace, "SF Mono", Menlo, Consolas, monospace';

const s = {
  wrap: { fontFamily: FONT, color: C.text, fontSize: 15, lineHeight: 1.55, background: "#ffffff", maxWidth: 760, margin: "0 auto", padding: "28px 28px 36px", borderRadius: 10 },
  h1: { fontSize: 24, margin: "0 0 4px", lineHeight: 1.25 },
  h2: { fontSize: 17, margin: "28px 0 10px", paddingBottom: 6, borderBottom: `2px solid ${C.border}` },
  muted: { color: C.muted, fontSize: 14, margin: 0 },
  table: { borderCollapse: "collapse", width: "100%", fontSize: 14, margin: "8px 0" },
  th: { textAlign: "left", padding: "6px 10px", borderBottom: `1px solid ${C.border}`, color: C.muted, fontWeight: 600 },
  td: { padding: "6px 10px", borderBottom: `1px solid ${C.border}`, verticalAlign: "top" },
  q: { border: `1px solid ${C.border}`, borderRadius: 10, padding: "14px 16px", margin: "14px 0" },
  label: { fontSize: 12, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", color: C.muted, margin: "12px 0 4px" },
  pre: { fontFamily: MONO, fontSize: 12.5, background: C.soft, border: `1px solid ${C.border}`, borderRadius: 8, padding: "10px 12px", whiteSpace: "pre-wrap", wordBreak: "break-word", margin: 0 },
  feedback: { background: "#eef3fd", borderLeft: `3px solid ${C.accent}`, padding: "8px 12px", borderRadius: 6, whiteSpace: "pre-wrap", margin: 0 },
  prompt: { fontSize: 14, color: "#3a3d42" },
} satisfies Record<string, CSSProperties>;

/** Question prompt as HTML, with inline styles added so tables and code survive being pasted into an email. */
function promptHtml(md: string) {
  return toHtml(md)
    .replace(/<table>/g, `<table style="border-collapse:collapse;margin:6px 0 10px;font-size:13px">`)
    .replace(/<th>/g, `<th style="border:1px solid ${C.border};padding:4px 8px;text-align:left;background:${C.soft}">`)
    .replace(/<td>/g, `<td style="border:1px solid ${C.border};padding:4px 8px">`)
    .replace(/<code>/g, `<code style="font-family:${MONO.replace(/"/g, "'")};font-size:0.9em;background:${C.soft};padding:1px 4px;border-radius:4px">`)
    .replace(/<p>/g, `<p style="margin:0 0 8px">`);
}

const fmt = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));
const TYPE_LABEL: Record<Question["type"], string> = { mcq: "Multiple choice", python: "Python", sql: "SQL", dataset: "Case study", written: "Written" };

export default async function ReportPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ key?: string; prompts?: string; activity?: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const sp = await searchParams;
  const showKey = sp.key !== "0";
  const showPrompts = sp.prompts !== "0";
  const showActivity = sp.activity !== "0";
  let c = await db().getById(id);
  if (!c) notFound();
  c = await finalizeIfTimedOut(c);

  const questions = questionsForCandidate(c);
  const coreCount = ASSESSMENT.core.length;
  const role = roleLabel(c.meta.role, !!c.started_at);
  const sections = [
    { name: "Core section", qs: questions.slice(0, coreCount), offset: 0 },
    { name: `Role section: ${role}`, qs: questions.slice(coreCount), offset: coreCount },
  ];
  const sum = (qs: Question[]) => qs.reduce((t, q) => t + (c!.scores[q.id]?.score ?? 0), 0);
  const max = (qs: Question[]) => qs.reduce((t, q) => t + q.points, 0);
  const unscored = questions.filter((q) => typeof c!.scores[q.id]?.score !== "number").length;
  const firstName = c.name.trim().split(/\s+/)[0];
  const date = c.submitted_at
    ? new Date(c.submitted_at).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "America/Chicago" })
    : null;

  // Activity recorded in the candidate's browser, shown in the header as plain facts.
  const act = Object.values(c.meta.activity ?? {});
  const pastes = act.reduce((t, a) => t + a.pastes, 0);
  const pastedChars = act.reduce((t, a) => t + a.pastedChars, 0);
  const copies = act.reduce((t, a) => t + a.copies, 0);
  const tabs = c.meta.tabSwitches ?? 0;
  const minutesUsed = c.started_at && c.submitted_at
    ? Math.round((new Date(c.submitted_at).getTime() - new Date(c.started_at).getTime()) / 60000)
    : null;
  const times = (n: number) => `${n.toLocaleString()} time${n === 1 ? "" : "s"}`;
  const activityItems = [
    minutesUsed !== null && `${Math.min(minutesUsed, c.time_limit_minutes)} of ${c.time_limit_minutes} minutes used${c.meta.autoSubmitted ? " (submitted automatically when time ran out)" : ""}`,
    `left the test tab ${times(tabs)}`,
    `pasted into answers ${times(pastes)}${pastes ? ` (${pastedChars.toLocaleString()} characters)` : ""}`,
    `copied from the test ${times(copies)}`,
  ].filter(Boolean) as string[];

  const href = ({ key = showKey, prompts = showPrompts, activity = showActivity }: { key?: boolean; prompts?: boolean; activity?: boolean }) => {
    const q = new URLSearchParams();
    if (!key) q.set("key", "0");
    if (!prompts) q.set("prompts", "0");
    if (!activity) q.set("activity", "0");
    const str = q.toString();
    return `/admin/c/${c!.id}/report${str ? `?${str}` : ""}`;
  };

  return (
    <main className="wide report-page">
      <div className="no-print">
        <p><Link href={`/admin/c/${c.id}`}>← Back to scoring</Link></p>
        {c.submitted_at === null && <p className="notice">This candidate hasn&apos;t submitted yet, so this report shows their last autosave.</p>}
        {unscored > 0 && (
          <p className="notice">
            {unscored} question{unscored === 1 ? " hasn't" : "s haven't"} been scored yet. Save scores on the scoring page before sending this.
          </p>
        )}
        <ReportToolbar
          email={c.email}
          subject={`${ASSESSMENT.title}: your results and feedback`}
          keyHref={href({ key: !showKey })}
          promptsHref={href({ prompts: !showPrompts })}
          activityHref={href({ activity: !showActivity })}
          showActivity={showActivity}
          showKey={showKey}
          showPrompts={showPrompts}
        />
      </div>

      <div id="report" style={s.wrap}>
        <p style={{ ...s.muted, textTransform: "uppercase", letterSpacing: "0.06em", fontSize: 12, fontWeight: 700 }}>{ASSESSMENT.title}</p>
        <h1 style={s.h1}>Results for {c.name}</h1>
        <p style={s.muted}>{role}{date && ` · submitted ${date}`}</p>
        {showActivity && (
          <div style={{ background: C.soft, border: `1px solid ${C.border}`, borderRadius: 8, padding: "10px 14px", marginTop: 14, fontSize: 14 }}>
            <p style={{ margin: 0, fontWeight: 600 }}>Test activity</p>
            <p style={{ margin: "2px 0 0" }}>{activityItems.map((t, i) => (i === 0 ? t[0].toUpperCase() + t.slice(1) : t)).join(" · ")}</p>
            <p style={{ ...s.muted, fontSize: 12.5, marginTop: 4 }}>
              These numbers are recorded automatically for everyone who takes the assessment. They haven&apos;t been used to judge your
              work and didn&apos;t affect your score. We include them because many real technical assessments track the same signals,
              and reviewers may ask about them. On future assessments, the easiest way to keep the focus on your work is to stay on
              the test tab, silence notifications, and type your answers directly in the editor rather than pasting them in.
            </p>
          </div>
        )}

        <table style={{ ...s.table, marginTop: 18 }}>
          <tbody>
            {sections.map((sec) => (
              <tr key={sec.name}>
                <td style={s.td}>{sec.name}</td>
                <td style={{ ...s.td, textAlign: "right", whiteSpace: "nowrap" }}>{fmt(sum(sec.qs))} / {max(sec.qs)}</td>
              </tr>
            ))}
            <tr>
              <td style={{ ...s.td, fontWeight: 700, borderBottom: "none" }}>Total</td>
              <td style={{ ...s.td, fontWeight: 700, textAlign: "right", borderBottom: "none", fontSize: 17 }}>{fmt(sum(questions))} / {max(questions)}</td>
            </tr>
          </tbody>
        </table>

        {c.overall_feedback?.trim() && (
          <>
            <h2 style={s.h2}>Overall feedback</h2>
            <p style={s.feedback}>{c.overall_feedback.trim()}</p>
          </>
        )}

        {sections.map((sec) => (
          <div key={sec.name}>
            <h2 style={s.h2}>{sec.name}</h2>
            {sec.qs.map((q, i) => (
              <QuestionBlock
                key={q.id}
                n={sec.offset + i + 1}
                q={q}
                answer={c!.answers[q.id]}
                score={c!.scores[q.id]?.score ?? null}
                comment={c!.scores[q.id]?.comment ?? ""}
                order={c!.meta.optionOrders?.[q.id]}
                showKey={showKey}
                showPrompt={showPrompts}
              />
            ))}
          </div>
        ))}

        <p style={{ ...s.muted, marginTop: 24 }}>
          Thanks for taking the assessment, {firstName}. If you have questions about any of this feedback, just reply to this email.
        </p>
      </div>
    </main>
  );
}

function QuestionBlock({ n, q, answer, score, comment, order, showKey, showPrompt }: {
  n: number; q: Question; answer?: Answer; score: number | null; comment: string; order?: number[]; showKey: boolean; showPrompt: boolean;
}) {
  const full = score === q.points;
  const zero = score === 0;
  const badge: CSSProperties = {
    float: "right", fontWeight: 700, fontSize: 14, padding: "2px 10px", borderRadius: 99, marginLeft: 12,
    background: score === null ? C.soft : full ? C.goodSoft : zero ? C.badSoft : "#fdf3dc",
    color: score === null ? C.muted : full ? C.good : zero ? C.bad : "#8a5a00",
  };
  const code = answer?.code?.trim();
  const writeup = answer?.writeup?.trim();

  return (
    <div style={s.q}>
      <span style={badge}>{score === null ? "Not scored" : `${fmt(score)} / ${q.points}`}</span>
      <p style={{ margin: 0, fontWeight: 700 }}>{n}. {q.title}</p>
      <p style={{ ...s.muted, fontSize: 13 }}>{TYPE_LABEL[q.type]}</p>
      {showPrompt && <div style={{ ...s.prompt, marginTop: 8 }} dangerouslySetInnerHTML={{ __html: promptHtml(q.prompt) }} />}

      {q.type === "mcq" ? (
        <McqAnswer q={q} picked={answer?.choice ?? []} order={order} showKey={showKey} />
      ) : (
        <>
          {code !== undefined && (
            <>
              <p style={s.label}>Your {q.type === "sql" ? "query" : "code"}</p>
              {code && code !== ("starter" in q ? q.starter.trim() : "") ? <pre style={s.pre}>{code}</pre> : <p style={{ ...s.muted, fontStyle: "italic" }}>No code submitted.</p>}
            </>
          )}
          {(q.type === "written" || q.type === "dataset") && (
            <>
              <p style={s.label}>{q.type === "dataset" ? "Your write-up" : "Your answer"}</p>
              {writeup ? <p style={{ margin: 0, whiteSpace: "pre-wrap" }}>{writeup}</p> : <p style={{ ...s.muted, fontStyle: "italic" }}>No answer submitted.</p>}
            </>
          )}
        </>
      )}

      {comment.trim() && (
        <>
          <p style={s.label}>Feedback</p>
          <p style={s.feedback}>{comment.trim()}</p>
        </>
      )}
    </div>
  );
}

function McqAnswer({ q, picked, order, showKey }: { q: Extract<Question, { type: "mcq" }>; picked: number[]; order?: number[]; showKey: boolean }) {
  const ids = order && order.length === q.options.length ? order : q.options.map((_, i) => i);
  return (
    <>
      <p style={s.label}>{q.correct.length > 1 ? "Options (select all that apply)" : "Options"}</p>
      <table style={{ ...s.table, margin: 0 }}>
        <tbody>
          {ids.map((oi, pos) => {
            const mine = picked.includes(oi);
            const right = q.correct.includes(oi);
            const tags = [mine && "your answer", showKey && right && "correct answer"].filter(Boolean).join(" · ");
            return (
              <tr key={oi}>
                <td style={{ ...s.td, width: 26, color: C.muted, fontWeight: 600 }}>{String.fromCharCode(65 + pos)}</td>
                <td style={{ ...s.td, fontWeight: mine ? 700 : 400, background: showKey && right ? C.goodSoft : mine ? C.badSoft : undefined }}>
                  {q.options[oi]}
                  {tags && <span style={{ display: "block", fontSize: 12, fontWeight: 600, color: showKey && right ? C.good : mine ? C.bad : C.muted }}>{tags}</span>}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {picked.length === 0 && <p style={{ ...s.muted, fontStyle: "italic", marginTop: 6 }}>No answer selected.</p>}
      {showKey && q.explanation && (
        <>
          <p style={s.label}>Why</p>
          <p style={{ margin: 0, fontSize: 14 }}>{q.explanation}</p>
        </>
      )}
    </>
  );
}
