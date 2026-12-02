import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { LocalTime } from "@/components/LocalTime";
import { db } from "@/lib/store";
import { ASSESSMENT, questionsForCandidate, roleLabel } from "@/lib/assessment";
import { finalizeIfTimedOut } from "@/lib/attempt";
import { status, STATUS_LABEL } from "@/lib/timing";
import { ReviewPanel } from "@/components/ReviewPanel";
import { generateDataset } from "@/lib/dataset";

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
            {c.meta.activity &&
              ` · pasted ${Object.values(c.meta.activity).reduce((s, a) => s + a.pastes, 0)}× (${Object.values(c.meta.activity)
                .reduce((s, a) => s + a.pastedChars, 0)
                .toLocaleString()} characters) · copied ${Object.values(c.meta.activity).reduce((s, a) => s + a.copies, 0)}×`}
          </p>
        </div>
        <Link className="btn secondary" href={`/admin/c/${c.id}/report`}>Results report for email</Link>
      </header>
      {s !== "submitted" && (
        <p className="notice">This candidate hasn&apos;t submitted yet. You&apos;re seeing their last autosave, which may change.</p>
      )}
      <ReviewPanel
        candidateId={c.id}
        questions={questionsForCandidate(c).map((q) => {
          if (q.type !== "dataset" || !c.meta.datasetSeed) return q;
          // Re-runs use this candidate's own data, and the notes show what their data actually contains.
          const { facts } = generateDataset(c.meta.datasetSeed);
          return {
            ...q,
            datasetUrl: `/admin/c/${c.id}/data/${q.datasetFilename}`,
            reference: `THIS CANDIDATE'S DATASET (their own version; numbers differ from other candidates')\n${facts}\n\n${q.reference ?? ""}`,
          };
        })}
        coreCount={ASSESSMENT.core.length}
        roleName={roleLabel(c.meta.role, !!c.started_at)}
        answers={c.answers}
        activity={c.meta.activity}
        scores={c.scores}
        overall={c.overall_feedback ?? ""}
        scoredBy={c.scored_by ?? ""}
        scoredAt={c.scored_at}
      />
    </main>
  );
}
