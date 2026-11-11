import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { LocalTime } from "@/components/LocalTime";
import { db } from "@/lib/store";
import { ASSESSMENT, questionsForCandidate, roleLabel } from "@/lib/assessment";
import { finalizeIfTimedOut } from "@/lib/attempt";
import { status, STATUS_LABEL } from "@/lib/timing";
import { ReviewPanel } from "@/components/ReviewPanel";

export const dynamic = "force-dynamic";

export default async function ReviewPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  let c = await db().getById(id);
  if (!c) notFound();
  c = await finalizeIfTimedOut(c);
  const s = status(c);
  const mins = c.started_at && c.submitted_at
    ? Math.round((new Date(c.submitted_at).getTime() - new Date(c.started_at).getTime()) / 60000)
    : null;

  return (
    <main className="wide">
      <p><Link href="/admin">← All candidates</Link></p>
      <header className="admin-top">
        <div>
          <p className="eyebrow">{STATUS_LABEL[s]} · {roleLabel(c.meta.role, !!c.started_at)}</p>
          <h1>{c.name}</h1>
          <p className="muted">{c.email ?? "No email"} · started <LocalTime iso={c.started_at} /> · submitted <LocalTime iso={c.submitted_at} />
            {mins !== null && ` · ${mins} of ${c.time_limit_minutes} min used`}
            {c.meta.autoSubmitted && " · auto-submitted at time limit"}
            {` · left the tab ${c.meta.tabSwitches ?? 0}×`}
          </p>
        </div>
      </header>
      {s !== "submitted" && (
        <p className="notice">This candidate hasn&apos;t submitted yet. You&apos;re seeing their last autosave, which may change.</p>
      )}
      <ReviewPanel
        candidateId={c.id}
        questions={questionsForCandidate(c)}
        coreCount={ASSESSMENT.core.length}
        roleName={roleLabel(c.meta.role, !!c.started_at)}
        answers={c.answers}
        scores={c.scores}
        overall={c.overall_feedback ?? ""}
        scoredBy={c.scored_by ?? ""}
        scoredAt={c.scored_at}
      />
    </main>
  );
}
