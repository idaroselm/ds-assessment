import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ASSESSMENT, firstVariants, maxPoints, questionsForCandidate, roleLabel, toPublic } from "@/lib/assessment";
import type { Question } from "@/lib/types";
import { finalizeIfTimedOut } from "@/lib/attempt";
import { db } from "@/lib/store";
import { deadline, status } from "@/lib/timing";
import { StartButton } from "@/components/StartButton";
import { TestRunner } from "@/components/TestRunner";
import { LocalTime } from "@/components/LocalTime";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: ASSESSMENT.title, robots: { index: false, follow: false } };


export default async function CandidatePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  let c = await db().getByToken(token);
  if (!c) notFound();
  c = await finalizeIfTimedOut(c);
  const s = status(c);

  if (s === "expired") {
    return (
      <main className="narrow">
        <h1>This link has expired</h1>
        <p>The last time to start this assessment was <LocalTime iso={c.expires_at} zone />, so it can no longer be started.</p>
        <p>If you still want to take it, contact the person who sent you the link and ask for a new one.</p>
      </main>
    );
  }

  if (s === "submitted") {
    return (
      <main className="narrow">
        <h1>Thank you, {c.name.split(" ")[0]}</h1>
        <p>Your assessment was submitted on <LocalTime iso={c.submitted_at} zone />{c.meta.autoSubmitted ? " (automatically, when time ran out)" : ""}.</p>
        <p>The evaluation team will review your answers and get back to you. You can close this page.</p>
      </main>
    );
  }

  if (s === "not_started") {
    const describe = (qs: Question[]) => {
      const n = (t: Question["type"]) => qs.filter((q) => q.type === t).length;
      const parts = [
        n("mcq") && `${n("mcq")} multiple choice`,
        n("python") && `${n("python")} Python`,
        n("sql") && `${n("sql")} SQL`,
        n("written") && `${n("written")} written`,
        n("dataset") && `${n("dataset")} applied case`,
      ].filter(Boolean);
      return `${qs.length} questions: ${parts.join(" · ")}`;
    };
    const corePts = maxPoints(firstVariants(ASSESSMENT.core));
    const rolePts = maxPoints(firstVariants(ASSESSMENT.tracks[0].questions));
    const roles = ASSESSMENT.tracks.map((t) => ({
      id: t.id,
      name: t.name,
      summary: t.summary,
      detail: `Role section: ${describe(firstVariants(t.questions))} · ${maxPoints(firstVariants(t.questions))} pts`,
    }));
    return (
      <main className="narrow">
        <p className="eyebrow">Technical assessment</p>
        <h1>{ASSESSMENT.title}</h1>
        <p className="lead">Hi {c.name.split(" ")[0]}. {ASSESSMENT.description}</p>
        <div className="facts">
          <div><strong>{c.time_limit_minutes} min</strong><span>time limit once you start</span></div>
          <div><strong>{corePts + rolePts} points</strong><span>core {corePts} + role section {rolePts}</span></div>
          <div>
            <span>Start by</span>
            <strong><LocalTime iso={c.expires_at} zone /></strong>
            <span>The test ends at this time, so start at least {c.time_limit_minutes} minutes before it to get the full time.</span>
          </div>
        </div>
        <p className="muted small">Core section (everyone): {describe(firstVariants(ASSESSMENT.core))}</p>
        <section className="rules" aria-labelledby="rules-title">
          <h2 id="rules-title">Assessment rules</h2>
          <ul>{ASSESSMENT.rules.map((r) => <li key={r}>{r}</li>)}</ul>
        </section>
        <h2>Before you begin</h2>
        <ul>{ASSESSMENT.instructions.map((i) => <li key={i}>{i}</li>)}</ul>
        <p className="muted small">Use a laptop or desktop with a recent version of Chrome, Edge, Firefox or Safari.</p>
        <StartButton token={token} minutes={c.time_limit_minutes} expiresAt={c.expires_at} roles={roles} />
      </main>
    );
  }

  const questions = questionsForCandidate(c);
  return (
    <TestRunner
      token={token}
      title={ASSESSMENT.title}
      candidateName={c.name}
      questions={questions.map((q) => {
        const pub = toPublic(q, c.meta.optionOrders?.[q.id]);
        // Candidates with a dataset seed download their own version of the case data.
        return pub.type === "dataset" && c.meta.datasetSeed ? { ...pub, datasetUrl: `/t/${token}/data/${pub.datasetFilename}` } : pub;
      })}
      roleName={roleLabel(c.meta.role, true)}
      coreCount={ASSESSMENT.core.length}
      initialAnswers={c.answers}
      initialTabSwitches={c.meta.tabSwitches ?? 0}
      initialActivity={c.meta.activity}
      deadlineIso={deadline(c)!.toISOString()}
      serverNowIso={new Date().toISOString()}
    />
  );
}
