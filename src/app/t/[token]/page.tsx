import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ASSESSMENT, maxPoints, toPublic } from "@/lib/assessment";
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
        <p>The window for this assessment closed on <LocalTime iso={c.expires_at} zone />. Please contact the person who sent you the link if you think this is a mistake.</p>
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
    const counts = ASSESSMENT.questions.reduce<Record<string, number>>((m, q) => ((m[q.type] = (m[q.type] ?? 0) + 1), m), {});
    return (
      <main className="narrow">
        <p className="eyebrow">Technical assessment</p>
        <h1>{ASSESSMENT.title}</h1>
        <p className="lead">Hi {c.name.split(" ")[0]}. {ASSESSMENT.description}</p>
        <div className="facts">
          <div><strong>{c.time_limit_minutes} min</strong><span>time limit once you start</span></div>
          <div><strong>{ASSESSMENT.questions.length} questions</strong><span>{maxPoints()} points total</span></div>
          <div><strong><LocalTime iso={c.expires_at} zone /></strong><span>you must start before this time</span></div>
        </div>
        <p className="muted small">
          {counts.mcq ?? 0} multiple choice · {counts.python ?? 0} Python · {counts.sql ?? 0} SQL · {counts.dataset ?? 0} applied data analysis
        </p>
        <h2>Before you begin</h2>
        <ul>{ASSESSMENT.instructions.map((i) => <li key={i}>{i}</li>)}</ul>
        <p className="muted small">Use a laptop or desktop with a recent version of Chrome, Edge, Firefox or Safari.</p>
        <StartButton token={token} minutes={c.time_limit_minutes} />
      </main>
    );
  }

  return (
    <TestRunner
      token={token}
      title={ASSESSMENT.title}
      candidateName={c.name}
      questions={ASSESSMENT.questions.map(toPublic)}
      initialAnswers={c.answers}
      initialTabSwitches={c.meta.tabSwitches ?? 0}
      deadlineIso={deadline(c)!.toISOString()}
      serverNowIso={new Date().toISOString()}
    />
  );
}
